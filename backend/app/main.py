import random
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func

from .database import engine, Base, get_db
from . import models, schemas

# Create tables if they do not exist
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Cloud Kitchen & Multi-Brand Order Manager API",
    version="1.0.0",
    description="Full-stack CRUD API for multi-brand cloud kitchen operations",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def serialize_menu_item(item: models.MenuItem) -> dict:
    return {
        "id": item.id,
        "brand_id": item.brand_id,
        "name": item.name,
        "category": item.category,
        "price": float(item.price),
        "is_veg": item.is_veg,
        "is_available": item.is_available,
        "prep_time_mins": item.prep_time_mins,
        "brand_name": item.brand.name if item.brand else None,
        "brand_color": item.brand.accent_color if item.brand else "#06b6d4",
    }


def serialize_order(order: models.Order) -> dict:
    items_list = []
    for oi in order.items:
        unit_p = float(oi.unit_price)
        items_list.append({
            "id": oi.id,
            "menu_item_id": oi.menu_item_id,
            "item_name": oi.menu_item.name if oi.menu_item else "Unknown Item",
            "brand_name": oi.menu_item.brand.name if (oi.menu_item and oi.menu_item.brand) else "Kitchen",
            "quantity": oi.quantity,
            "unit_price": unit_p,
            "subtotal": round(unit_p * oi.quantity, 2),
        })
    return {
        "id": order.id,
        "order_code": order.order_code,
        "customer_name": order.customer_name,
        "customer_phone": order.customer_phone,
        "delivery_platform": order.delivery_platform,
        "status": order.status,
        "total_amount": float(order.total_amount),
        "notes": order.notes or "",
        "created_at": order.created_at,
        "items": items_list,
    }


# ==================== ANALYTICS DASHBOARD ====================
@app.get("/api/dashboard")
def get_dashboard_metrics(db: Session = Depends(get_db)):
    total_orders = db.query(func.count(models.Order.id)).scalar() or 0
    active_orders = (
        db.query(func.count(models.Order.id))
        .filter(models.Order.status.in_(["New", "Preparing", "Packed", "Out for Delivery"]))
        .scalar()
        or 0
    )
    total_revenue = (
        db.query(func.coalesce(func.sum(models.Order.total_amount), 0))
        .filter(models.Order.status != "Cancelled")
        .scalar()
    )
    active_brands = db.query(func.count(models.Brand.id)).filter(models.Brand.is_active == True).scalar() or 0

    brand_stats = (
        db.query(
            models.Brand.id,
            models.Brand.name,
            models.Brand.accent_color,
            func.coalesce(func.sum(models.OrderItem.quantity * models.OrderItem.unit_price), 0).label("revenue"),
            func.coalesce(func.sum(models.OrderItem.quantity), 0).label("units_sold"),
        )
        .outerjoin(models.MenuItem, models.MenuItem.brand_id == models.Brand.id)
        .outerjoin(models.OrderItem, models.OrderItem.menu_item_id == models.MenuItem.id)
        .outerjoin(models.Order, (models.Order.id == models.OrderItem.order_id) & (models.Order.status != "Cancelled"))
        .group_by(models.Brand.id, models.Brand.name, models.Brand.accent_color)
        .all()
    )

    return {
        "total_orders": total_orders,
        "active_orders": active_orders,
        "total_revenue": float(total_revenue),
        "active_brands": active_brands,
        "brand_breakdown": [
            {
                "id": b.id,
                "name": b.name,
                "accent_color": b.accent_color,
                "revenue": float(b.revenue),
                "units_sold": int(b.units_sold),
            }
            for b in brand_stats
        ],
    }


# ==================== BRANDS CRUD ====================
@app.get("/api/brands", response_model=List[schemas.BrandOut])
def list_brands(db: Session = Depends(get_db)):
    return db.query(models.Brand).order_by(models.Brand.id.asc()).all()


@app.post("/api/brands", response_model=schemas.BrandOut, status_code=201)
def create_brand(payload: schemas.BrandCreate, db: Session = Depends(get_db)):
    exists = db.query(models.Brand).filter(models.Brand.name == payload.name).first()
    if exists:
        raise HTTPException(status_code=400, detail="Brand with this name already exists")
    brand = models.Brand(**payload.model_dump())
    db.add(brand)
    db.commit()
    db.refresh(brand)
    return brand


@app.put("/api/brands/{brand_id}", response_model=schemas.BrandOut)
def update_brand(brand_id: int, payload: schemas.BrandUpdate, db: Session = Depends(get_db)):
    brand = db.query(models.Brand).filter(models.Brand.id == brand_id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(brand, k, v)
    db.commit()
    db.refresh(brand)
    return brand


@app.delete("/api/brands/{brand_id}")
def delete_brand(brand_id: int, db: Session = Depends(get_db)):
    brand = db.query(models.Brand).filter(models.Brand.id == brand_id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
    db.delete(brand)
    db.commit()
    return {"message": "Brand deleted successfully"}


# ==================== MENU ITEMS CRUD ====================
@app.get("/api/menu", response_model=List[schemas.MenuItemOut])
def list_menu_items(
    brand_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    veg_only: Optional[bool] = Query(None),
    db: Session = Depends(get_db),
):
    query = db.query(models.MenuItem).options(joinedload(models.MenuItem.brand))
    if brand_id:
        query = query.filter(models.MenuItem.brand_id == brand_id)
    if search:
        query = query.filter(models.MenuItem.name.ilike(f"%{search}%"))
    if veg_only:
        query = query.filter(models.MenuItem.is_veg == True)
    items = query.order_by(models.MenuItem.id.desc()).all()
    return [serialize_menu_item(i) for i in items]


@app.post("/api/menu", response_model=schemas.MenuItemOut, status_code=201)
def create_menu_item(payload: schemas.MenuItemCreate, db: Session = Depends(get_db)):
    brand = db.query(models.Brand).filter(models.Brand.id == payload.brand_id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Selected brand does not exist")
    item = models.MenuItem(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    item = db.query(models.MenuItem).options(joinedload(models.MenuItem.brand)).get(item.id)
    return serialize_menu_item(item)


@app.put("/api/menu/{item_id}", response_model=schemas.MenuItemOut)
def update_menu_item(item_id: int, payload: schemas.MenuItemUpdate, db: Session = Depends(get_db)):
    item = db.query(models.MenuItem).filter(models.MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    db.commit()
    item = db.query(models.MenuItem).options(joinedload(models.MenuItem.brand)).get(item.id)
    return serialize_menu_item(item)


@app.delete("/api/menu/{item_id}")
def delete_menu_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(models.MenuItem).filter(models.MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    in_orders = db.query(models.OrderItem).filter(models.OrderItem.menu_item_id == item_id).first()
    if in_orders:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete dish linked to existing orders. Toggle availability to Sold Out instead.",
        )
    db.delete(item)
    db.commit()
    return {"message": "Menu item deleted"}


# ==================== ORDERS CRUD ====================
@app.get("/api/orders", response_model=List[schemas.OrderOut])
def list_orders(
    status: Optional[str] = Query(None),
    platform: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    query = db.query(models.Order).options(
        joinedload(models.Order.items).joinedload(models.OrderItem.menu_item).joinedload(models.MenuItem.brand)
    )
    if status and status != "All":
        query = query.filter(models.Order.status == status)
    if platform and platform != "All":
        query = query.filter(models.Order.delivery_platform == platform)
    orders = query.order_by(models.Order.id.desc()).all()
    return [serialize_order(o) for o in orders]


@app.post("/api/orders", response_model=schemas.OrderOut, status_code=201)
def create_order(payload: schemas.OrderCreate, db: Session = Depends(get_db)):
    code = f"CK-{random.randint(2000, 9999)}"
    while db.query(models.Order).filter(models.Order.order_code == code).first():
        code = f"CK-{random.randint(2000, 9999)}"

    new_order = models.Order(
        order_code=code,
        customer_name=payload.customer_name,
        customer_phone=payload.customer_phone,
        delivery_platform=payload.delivery_platform,
        status="New",
        notes=payload.notes,
        total_amount=0.0,
    )
    db.add(new_order)
    db.flush()

    total = 0.0
    for entry in payload.items:
        menu_item = db.query(models.MenuItem).filter(models.MenuItem.id == entry.menu_item_id).first()
        if not menu_item:
            db.rollback()
            raise HTTPException(status_code=404, detail=f"Menu item ID {entry.menu_item_id} not found")
        if not menu_item.is_available:
            db.rollback()
            raise HTTPException(status_code=400, detail=f"'{menu_item.name}' is currently Sold Out")

        unit_price = float(menu_item.price)
        total += unit_price * entry.quantity
        db.add(
            models.OrderItem(
                order_id=new_order.id,
                menu_item_id=menu_item.id,
                quantity=entry.quantity,
                unit_price=unit_price,
            )
        )

    new_order.total_amount = round(total, 2)
    db.commit()

    created = (
        db.query(models.Order)
        .options(joinedload(models.Order.items).joinedload(models.OrderItem.menu_item).joinedload(models.MenuItem.brand))
        .get(new_order.id)
    )
    return serialize_order(created)


@app.put("/api/orders/{order_id}", response_model=schemas.OrderOut)
def update_order(order_id: int, payload: schemas.OrderUpdate, db: Session = Depends(get_db)):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(order, k, v)
    db.commit()
    updated = (
        db.query(models.Order)
        .options(joinedload(models.Order.items).joinedload(models.OrderItem.menu_item).joinedload(models.MenuItem.brand))
        .get(order.id)
    )
    return serialize_order(updated)


@app.delete("/api/orders/{order_id}")
def delete_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    db.delete(order)
    db.commit()
    return {"message": f"Order {order.order_code} deleted"}
