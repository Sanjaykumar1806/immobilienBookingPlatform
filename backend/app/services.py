"""Shared query and business-logic helpers."""

from datetime import date
from decimal import ROUND_HALF_UP, Decimal

from fastapi import HTTPException, status
from sqlalchemy import Select, func, select

from app.config import settings
from app.models import Listing, ListingImage, Review
from app.schemas import ListingCard, Quote

CENT = Decimal("0.01")
LONG_STAY_NIGHTS = 28


def money(value: Decimal) -> Decimal:
    return value.quantize(CENT, rounding=ROUND_HALF_UP)


def quote_stay(listing: Listing, check_in: date, check_out: date) -> Quote:
    nights = (check_out - check_in).days
    if nights <= 0:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Check-out must be after check-in")
    long_stay = bool(listing.monthly_price) and nights >= LONG_STAY_NIGHTS
    nightly = money(listing.monthly_price / 30) if long_stay else listing.price_per_night
    # A monthly rate is only a "discount" if it is actually cheaper than the nightly rate.
    if long_stay and nightly >= listing.price_per_night:
        nightly, long_stay = listing.price_per_night, False
    subtotal = money(nightly * nights)
    cleaning = money(listing.cleaning_fee or Decimal("0"))
    service = money(subtotal * Decimal(str(settings.service_fee_rate)))
    return Quote(
        nights=nights,
        nightly_rate=nightly,
        subtotal=subtotal,
        cleaning_fee=cleaning,
        service_fee=service,
        total=subtotal + cleaning + service,
        long_stay_discount=long_stay,
    )


def rating_subquery():
    return (
        select(
            Review.listing_id,
            func.avg(Review.rating).label("rating"),
            func.count(Review.id).label("review_count"),
        )
        .group_by(Review.listing_id)
        .subquery()
    )


def cover_image_expr():
    return (
        select(ListingImage.url)
        .where(ListingImage.listing_id == Listing.id)
        .order_by(ListingImage.position, ListingImage.id)
        .limit(1)
        .correlate(Listing)
        .scalar_subquery()
    )


def card_query() -> Select:
    ratings = rating_subquery()
    return select(
        Listing,
        ratings.c.rating,
        func.coalesce(ratings.c.review_count, 0).label("review_count"),
        cover_image_expr().label("cover_image"),
    ).outerjoin(ratings, ratings.c.listing_id == Listing.id)


def to_card(row) -> ListingCard:
    listing, rating, review_count, cover = row
    return ListingCard(
        id=listing.id,
        title=listing.title,
        property_type=listing.property_type,
        city=listing.city,
        country=listing.country,
        price_per_night=listing.price_per_night,
        monthly_price=listing.monthly_price,
        max_guests=listing.max_guests,
        bedrooms=listing.bedrooms,
        beds=listing.beds,
        cover_image=cover,
        rating=round(float(rating), 2) if rating is not None else None,
        review_count=review_count,
        is_active=listing.is_active,
    )
