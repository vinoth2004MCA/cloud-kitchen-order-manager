from sqlalchemy import Column, Integer, String, Boolean, Numeric, ForeignKey, Enum, TIMESTAMP
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .database import Base


class Brand(Base):
    __tablename__ = "brands"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    cuisine_type = Column(String(80), nullable=False)
    accent_color = Column(String(20), default="#06b6d4")
    is_active = Column(Boolean, default=True)
    created_at = Column(TIMESTAMP, server_default=func.now())

    menu_items = relationship("MenuItem", back_populates="brand", cascade="all, delete-orphan")


class MenuItem(Base):
    __tablename__ = "menu_items"

    id = Column(Integer, primary_key=True, index=True)
    brand_id = Column(Integer, ForeignKey("brands.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(120), nullable=False)
    category = Column(String(60), nullable=False)
    price = Column(Numeric(10, 2), nullable=False)
    is_veg = Column(Boolean, default=True)
    is_available = Column(Boolean, default=True)
    prep_time_mins = Column(Integer, default=15)
    created_at = Column(TIMESTAMP, server_default=func.now())

    brand = relationship("Brand", back_populates="menu_items")
    order_items = relationship("OrderItem", back_populates="menu_item")


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    order_code = Column(String(25), unique=True, nullable=False)
    customer_name = Column(String(100), nullable=False)
    customer_phone = Column(String(20), nullable=False)
    delivery_platform = Column(
        Enum("Direct", "Swiggy", "Zomato", "ONDC", name="delivery_platform_enum"),
        default="Direct",
    )
    status = Column(
        Enum("New", "Preparing", "Packed", "Out for Delivery", "Delivered", "Cancelled", name="order_status_enum"),
        default="New",
    )
    total_amount = Column(Numeric(10, 2), nullable=False, default=0.00)
    notes = Column(String(255), default="")
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False)
    menu_item_id = Column(Integer, ForeignKey("menu_items.id", ondelete="RESTRICT"), nullable=False)
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Numeric(10, 2), nullable=False)

    order = relationship("Order", back_populates="items")
    menu_item = relationship("MenuItem", back_populates="order_items")
