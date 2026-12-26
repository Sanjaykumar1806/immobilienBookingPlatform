import uuid
from datetime import date
from decimal import Decimal
from pathlib import Path
from typing import Annotated, Literal

from fastapi import APIRouter, File, HTTPException, Query, UploadFile, status
from sqlalchemy import and_, exists, func, or_, select
from sqlalchemy.orm import selectinload

from app.config import settings
from app.deps import DB, Host, OptionalUser
from app.models import BOOKING_CONFIRMED, Booking, Listing, ListingImage, Review
from app.schemas import (
    DateRange,
    ImageOut,
    ListingCard,
    ListingCreate,
    ListingDetail,
    ListingUpdate,
    Page,
    PropertyType,
    Quote,
    ReviewOut,
)
from app.services import card_query, quote_stay, rating_subquery, to_card

router = APIRouter(prefix="/api/listings", tags=["listings"])

ALLOWED_IMAGE_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}


def overlaps(check_in: date, check_out: date):
    return and_(
        Booking.status == BOOKING_CONFIRMED,
        Booking.check_in < check_out,
        Booking.check_out > check_in,
    )


@router.get("", response_model=Page[ListingCard])
async def search_listings(
    db: DB,
    location: str | None = None,
    check_in: date | None = None,
    check_out: date | None = None,
    guests: int | None = Query(None, ge=1),
    min_price: Decimal | None = Query(None, ge=0),
    max_price: Decimal | None = Query(None, ge=0),
    property_type: PropertyType | None = None,
    bedrooms: int | None = Query(None, ge=0),
    long_term: bool = False,
    sort: Literal["recommended", "price_asc", "price_desc", "rating", "newest"] = "recommended",
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=48),
):
    stmt = card_query().where(Listing.is_active.is_(True))

    if location:
        term = f"%{location.strip().lower()}%"
        stmt = stmt.where(
            or_(
                func.lower(Listing.city).like(term),
                func.lower(Listing.country).like(term),
                func.lower(Listing.title).like(term),
            )
        )
    if guests:
        stmt = stmt.where(Listing.max_guests >= guests)
    if min_price is not None:
        stmt = stmt.where(Listing.price_per_night >= min_price)
    if max_price is not None:
        stmt = stmt.where(Listing.price_per_night <= max_price)
    if property_type:
        stmt = stmt.where(Listing.property_type == property_type)
    if bedrooms:
        stmt = stmt.where(Listing.bedrooms >= bedrooms)
    if long_term:
        stmt = stmt.where(Listing.monthly_price.is_not(None))
    if check_in and check_out:
        if check_out <= check_in:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Check-out must be after check-in")
        stmt = stmt.where(
            ~exists().where(Booking.listing_id == Listing.id, overlaps(check_in, check_out)),
            Listing.min_nights <= (check_out - check_in).days,
        )

    total = await db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery()))

    rating_col = stmt.selected_columns.rating
    order = {
        "price_asc": [Listing.price_per_night.asc()],
        "price_desc": [Listing.price_per_night.desc()],
        "rating": [rating_col.desc().nulls_last()],
        "newest": [Listing.created_at.desc()],
        "recommended": [rating_col.desc().nulls_last(), Listing.created_at.desc()],
    }[sort]
    stmt = stmt.order_by(*order, Listing.id).offset((page - 1) * page_size).limit(page_size)

    rows = (await db.execute(stmt)).all()
    return Page[ListingCard](items=[to_card(r) for r in rows], total=total or 0, page=page, page_size=page_size)


async def load_listing(db: DB, listing_id: int) -> Listing:
    listing = await db.scalar(
        select(Listing)
        .where(Listing.id == listing_id)
        .options(selectinload(Listing.images), selectinload(Listing.host))
    )
    if not listing:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Listing not found")
    return listing


def ensure_owner(listing: Listing, host_id: int) -> None:
    if listing.host_id != host_id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not own this listing")


@router.get("/{listing_id}", response_model=ListingDetail)
async def get_listing(listing_id: int, db: DB, user: OptionalUser):
    listing = await load_listing(db, listing_id)
    if not listing.is_active and (not user or user.id != listing.host_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Listing not found")
    ratings = rating_subquery()
    row = (await db.execute(select(ratings.c.rating, ratings.c.review_count).where(ratings.c.listing_id == listing_id))).first()
    detail = ListingDetail.model_validate(listing)
    if row:
        detail.rating = round(float(row.rating), 2)
        detail.review_count = row.review_count
    return detail


@router.get("/{listing_id}/availability", response_model=list[DateRange])
async def get_booked_ranges(listing_id: int, db: DB):
    """Booked (unavailable) date ranges from today on. check_out is exclusive."""
    rows = await db.execute(
        select(Booking.check_in, Booking.check_out)
        .where(
            Booking.listing_id == listing_id,
            Booking.status == BOOKING_CONFIRMED,
            Booking.check_out > date.today(),
        )
        .order_by(Booking.check_in)
    )
    return [DateRange(check_in=r.check_in, check_out=r.check_out) for r in rows]


@router.get("/{listing_id}/quote", response_model=Quote)
async def get_quote(listing_id: int, check_in: date, check_out: date, db: DB):
    listing = await db.get(Listing, listing_id)
    if not listing:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Listing not found")
    return quote_stay(listing, check_in, check_out)


@router.get("/{listing_id}/reviews", response_model=Page[ReviewOut])
async def list_reviews(
    listing_id: int, db: DB, page: int = Query(1, ge=1), page_size: int = Query(10, ge=1, le=50)
):
    base = select(Review).where(Review.listing_id == listing_id)
    total = await db.scalar(select(func.count()).select_from(base.subquery()))
    reviews = await db.scalars(
        base.options(selectinload(Review.author))
        .order_by(Review.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return Page[ReviewOut](items=list(reviews), total=total or 0, page=page, page_size=page_size)


@router.post("", response_model=ListingDetail, status_code=201)
async def create_listing(data: ListingCreate, host: Host, db: DB):
    payload = data.model_dump(exclude={"image_urls"})
    listing = Listing(**payload, host_id=host.id)
    listing.images = [ListingImage(url=str(u), position=i) for i, u in enumerate(data.image_urls)]
    db.add(listing)
    await db.commit()
    return ListingDetail.model_validate(await load_listing(db, listing.id))


@router.patch("/{listing_id}", response_model=ListingDetail)
async def update_listing(listing_id: int, data: ListingUpdate, host: Host, db: DB):
    listing = await load_listing(db, listing_id)
    ensure_owner(listing, host.id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(listing, field, value)
    await db.commit()
    db.expire_all()
    return ListingDetail.model_validate(await load_listing(db, listing_id))


@router.delete("/{listing_id}", status_code=204)
async def delete_listing(listing_id: int, host: Host, db: DB):
    listing = await load_listing(db, listing_id)
    ensure_owner(listing, host.id)
    has_upcoming = await db.scalar(
        select(
            exists().where(
                Booking.listing_id == listing_id,
                Booking.status == BOOKING_CONFIRMED,
                Booking.check_out > date.today(),
            )
        )
    )
    if has_upcoming:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "This listing has upcoming bookings. Deactivate it instead, or cancel the bookings first.",
        )
    await db.delete(listing)
    await db.commit()


@router.post("/{listing_id}/images", response_model=list[ImageOut], status_code=201)
async def upload_images(listing_id: int, host: Host, db: DB, files: Annotated[list[UploadFile], File()]):
    listing = await load_listing(db, listing_id)
    ensure_owner(listing, host.id)
    if len(listing.images) + len(files) > 20:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "A listing can have at most 20 photos")

    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    max_bytes = settings.max_upload_mb * 1024 * 1024
    next_pos = max((img.position for img in listing.images), default=-1) + 1
    created: list[ListingImage] = []
    for f in files:
        ext = ALLOWED_IMAGE_TYPES.get(f.content_type or "")
        if not ext:
            raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, f"{f.filename}: only JPEG, PNG or WebP")
        content = await f.read(max_bytes + 1)
        if len(content) > max_bytes:
            raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, f"{f.filename} is over {settings.max_upload_mb} MB")
        name = f"{uuid.uuid4().hex}{ext}"
        (upload_dir / name).write_bytes(content)
        img = ListingImage(listing_id=listing_id, url=f"/uploads/{name}", position=next_pos)
        next_pos += 1
        db.add(img)
        created.append(img)
    await db.commit()
    return created


@router.delete("/{listing_id}/images/{image_id}", status_code=204)
async def delete_image(listing_id: int, image_id: int, host: Host, db: DB):
    listing = await load_listing(db, listing_id)
    ensure_owner(listing, host.id)
    img = next((i for i in listing.images if i.id == image_id), None)
    if not img:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Image not found")
    if img.url.startswith("/uploads/"):
        (Path(settings.upload_dir) / img.url.removeprefix("/uploads/")).unlink(missing_ok=True)
    await db.delete(img)
    await db.commit()
