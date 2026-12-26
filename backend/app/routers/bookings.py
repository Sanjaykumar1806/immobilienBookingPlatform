from datetime import date

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import exists, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import selectinload

from app.deps import DB, CurrentUser
from app.models import BOOKING_CANCELLED, BOOKING_CONFIRMED, Booking, Listing, Review
from app.schemas import BookingCreate, BookingGuest, BookingListing, BookingOut, ReviewCreate, ReviewOut
from app.services import quote_stay

router = APIRouter(prefix="/api", tags=["bookings"])

DATES_TAKEN = "Those dates are no longer available. Please choose different dates."


def booking_out(b: Booking, has_review: bool = False, include_guest: bool = False) -> BookingOut:
    cover = b.listing.images[0].url if b.listing.images else None
    return BookingOut(
        id=b.id,
        listing_id=b.listing_id,
        check_in=b.check_in,
        check_out=b.check_out,
        guests=b.guests,
        nightly_rate=b.nightly_rate,
        cleaning_fee=b.cleaning_fee,
        service_fee=b.service_fee,
        total_price=b.total_price,
        status=b.status,
        created_at=b.created_at,
        listing=BookingListing(
            id=b.listing.id, title=b.listing.title, city=b.listing.city, country=b.listing.country, cover_image=cover
        ),
        guest=BookingGuest.model_validate(b.guest) if include_guest else None,
        has_review=has_review,
    )


BOOKING_LOAD = (
    selectinload(Booking.listing).selectinload(Listing.images),
    selectinload(Booking.guest),
)


@router.post("/bookings", response_model=BookingOut, status_code=201)
async def create_booking(data: BookingCreate, user: CurrentUser, db: DB):
    listing = await db.get(Listing, data.listing_id)
    if not listing or not listing.is_active:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Listing not found")
    if listing.host_id == user.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You can't book your own listing")
    if data.check_in < date.today():
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Check-in can't be in the past")
    if data.guests > listing.max_guests:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, f"This place allows at most {listing.max_guests} guests")

    q = quote_stay(listing, data.check_in, data.check_out)
    if q.nights < listing.min_nights:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, f"Minimum stay is {listing.min_nights} nights")

    taken = await db.scalar(
        select(
            exists().where(
                Booking.listing_id == listing.id,
                Booking.status == BOOKING_CONFIRMED,
                Booking.check_in < data.check_out,
                Booking.check_out > data.check_in,
            )
        )
    )
    if taken:
        raise HTTPException(status.HTTP_409_CONFLICT, DATES_TAKEN)

    booking = Booking(
        listing_id=listing.id,
        guest_id=user.id,
        check_in=data.check_in,
        check_out=data.check_out,
        guests=data.guests,
        nightly_rate=q.nightly_rate,
        cleaning_fee=q.cleaning_fee,
        service_fee=q.service_fee,
        total_price=q.total,
        status=BOOKING_CONFIRMED,  # Payment is mocked in the MVP: bookings confirm instantly.
    )
    db.add(booking)
    try:
        await db.commit()
    except IntegrityError:
        # Another request grabbed the same dates between our check and insert;
        # the database exclusion constraint rejected the overlap.
        await db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, DATES_TAKEN)

    booking = await db.scalar(select(Booking).where(Booking.id == booking.id).options(*BOOKING_LOAD))
    return booking_out(booking)


@router.get("/bookings/me", response_model=list[BookingOut])
async def my_bookings(user: CurrentUser, db: DB):
    bookings = (
        await db.scalars(
            select(Booking)
            .where(Booking.guest_id == user.id)
            .options(*BOOKING_LOAD)
            .order_by(Booking.check_in.desc())
        )
    ).all()
    reviewed = set(
        await db.scalars(select(Review.booking_id).where(Review.booking_id.in_([b.id for b in bookings])))
    )
    return [booking_out(b, has_review=b.id in reviewed) for b in bookings]


@router.post("/bookings/{booking_id}/cancel", response_model=BookingOut)
async def cancel_booking(booking_id: int, user: CurrentUser, db: DB):
    booking = await db.scalar(select(Booking).where(Booking.id == booking_id).options(*BOOKING_LOAD))
    if not booking:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Booking not found")
    is_host = booking.listing.host_id == user.id
    if booking.guest_id != user.id and not is_host:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Not your booking")
    if booking.status != BOOKING_CONFIRMED:
        raise HTTPException(status.HTTP_409_CONFLICT, "Booking is already cancelled")
    if booking.check_in <= date.today():
        raise HTTPException(status.HTTP_409_CONFLICT, "Stays that have started can't be cancelled online")
    booking.status = BOOKING_CANCELLED
    await db.commit()
    return booking_out(booking, include_guest=is_host)


@router.post("/reviews", response_model=ReviewOut, status_code=201)
async def create_review(data: ReviewCreate, user: CurrentUser, db: DB):
    booking = await db.get(Booking, data.booking_id)
    if not booking or booking.guest_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Booking not found")
    if booking.status != BOOKING_CONFIRMED or booking.check_out > date.today():
        raise HTTPException(status.HTTP_409_CONFLICT, "You can review a stay once it has finished")
    review = Review(
        listing_id=booking.listing_id,
        booking_id=booking.id,
        author_id=user.id,
        rating=data.rating,
        comment=data.comment.strip(),
    )
    db.add(review)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "You already reviewed this stay")
    return await db.scalar(select(Review).where(Review.id == review.id).options(selectinload(Review.author)))
