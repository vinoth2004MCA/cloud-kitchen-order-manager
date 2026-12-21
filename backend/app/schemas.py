from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime


# --- Brand Schemas ---
class BrandBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    cuisine_type: str = Field(..., min_length=2, max_length=80)
    accent_color: str = "#06b6d4"
    is_active: bool = True


class BrandCreate(BrandBase):
    pass


class BrandUpdate(BaseModel):
    name: Optional[str] = None
    cuisine_type: Optional[str] = None
    accent_color: Optional[str] = None
    is_active: Optional[bool] = None


class BrandOut(BrandBase):
    id: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# --- Menu Item Schemas ---
class MenuItemBase(BaseModel):
    brand_id: int
    name: str = Field(..., min_length=2, max_length=120)
    category: str = Field(..., min_length=2, max_length=60)
    price: float = Field(..., gt=0)
    is_veg: bool = True
    is_available: bool = True
    prep_time_mins: int = Field(default=15, ge=1, le=120)


class MenuItemCreate(MenuItemBase):
    pass


class MenuItemUpdate(BaseModel):
    brand_id: Optional[int] = None
    name: Optional[str] = None
    category: Optional[str] = None
    price: Optional[float] = Field(default=None, gt=0)
    is_veg: Optional[bool] = None
    is_available: Optional[bool] = None
    prep_time_mins: Optional[int] = Field(default=None, ge=1, le=120)


class MenuItemOut(MenuItemBase):
    id: int
    brand_name: Optional[str] = None
    brand_color: Optional[str] = None

    class Config:
        from_attributes = True


# --- Order Schemas ---
class OrderItemInput(BaseModel):
    menu_item_id: int
    quantity: int = Field(..., ge=1, le=50)


class OrderItemOut(BaseModel):
    id: int
    menu_item_id: int
    item_name: str
    brand_name: str
    quantity: int
    unit_price: float
    subtotal: float


class OrderCreate(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=100)
    customer_phone: str = Field(..., min_length=7, max_length=20)
    delivery_platform: str = "Direct"
    notes: str = ""
    items: List[OrderItemInput] = Field(..., min_length=1)


class OrderUpdate(BaseModel):
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    delivery_platform: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class OrderOut(BaseModel):
    id: int
    order_code: str
    customer_name: str
    customer_phone: str
    delivery_platform: str
    status: str
    total_amount: float
    notes: str
    created_at: Optional[datetime] = None
    items: List[OrderItemOut] = []

    class Config:
        from_attributes = True
