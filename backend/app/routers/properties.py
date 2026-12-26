"""Immobilien: homes and land for sale or long-term rent. Buyers and tenants contact the owner; there are no bookings."""

from decimal import Decimal
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import selectinload

from app.deps import DB, OptionalUser
from app.models import Property, PropertyImage, PropertyInquiry
from app.schemas import InquiryCreate, InquiryOut, OfferType, Page, PropertyCard, PropertyDetail, RealEstateType

router = APIRouter(prefix="/api/properties", tags=["properties"])


def cover_image_expr():
    return (
        select(PropertyImage.url)
        .where(PropertyImage.property_id == Property.id)
        .order_by(PropertyImage.position, PropertyImage.id)
        .limit(1)
        .correlate(Property)
        .scalar_subquery()
    )


@router.get("", response_model=Page[PropertyCard])
async def search_properties(
    db: DB,
    offer_type: OfferType | None = None,
    location: str | None = None,
    property_type: RealEstateType | None = None,
    min_price: Decimal | None = Query(None, ge=0),
    max_price: Decimal | None = Query(None, ge=0),
    min_rooms: float | None = Query(None, ge=0),
    min_area: float | None = Query(None, ge=0),
    sort: Literal["newest", "price_asc", "price_desc", "area_desc"] = "newest",
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=48),
):
    stmt = select(Property, cover_image_expr().label("cover_image")).where(Property.is_active.is_(True))

    if offer_type:
        stmt = stmt.where(Property.offer_type == offer_type)
    if location:
        term = f"%{location.strip().lower()}%"
        stmt = stmt.where(
            or_(
                func.lower(Property.city).like(term),
                func.lower(Property.country).like(term),
                func.lower(Property.postal_code).like(term),
                func.lower(Property.title).like(term),
            )
        )
    if property_type:
        stmt = stmt.where(Property.property_type == property_type)
    if min_price is not None:
        stmt = stmt.where(Property.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Property.price <= max_price)
    if min_rooms:
        stmt = stmt.where(Property.rooms >= min_rooms)
    if min_area:
        stmt = stmt.where(Property.living_area >= min_area)

    total = await db.scalar(select(func.count()).select_from(stmt.subquery()))

    order = {
        "newest": Property.created_at.desc(),
        "price_asc": Property.price.asc(),
        "price_desc": Property.price.desc(),
        "area_desc": Property.living_area.desc(),
    }[sort]
    stmt = stmt.order_by(order, Property.id).offset((page - 1) * page_size).limit(page_size)

    items = [
        PropertyCard(
            id=p.id,
            offer_type=p.offer_type,
            property_type=p.property_type,
            title=p.title,
            city=p.city,
            country=p.country,
            price=p.price,
            living_area=p.living_area,
            rooms=p.rooms,
            bedrooms=p.bedrooms,
            cover_image=cover,
            created_at=p.created_at,
        )
        for p, cover in (await db.execute(stmt)).all()
    ]
    return Page[PropertyCard](items=items, total=total or 0, page=page, page_size=page_size)


@router.get("/{property_id}", response_model=PropertyDetail)
async def get_property(property_id: int, db: DB, user: OptionalUser):
    prop = await db.scalar(
        select(Property)
        .where(Property.id == property_id)
        .options(selectinload(Property.images), selectinload(Property.owner))
    )
    if not prop or (not prop.is_active and (not user or user.id != prop.owner_id)):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Property not found")
    return prop


@router.post("/{property_id}/inquiries", response_model=InquiryOut, status_code=201)
async def create_inquiry(property_id: int, data: InquiryCreate, db: DB, user: OptionalUser):
    prop = await db.get(Property, property_id)
    if not prop or not prop.is_active:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Property not found")
    if user and user.id == prop.owner_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You can't send an inquiry about your own property")
    inquiry = PropertyInquiry(property_id=property_id, user_id=user.id if user else None, **data.model_dump())
    db.add(inquiry)
    await db.commit()
    return inquiry
