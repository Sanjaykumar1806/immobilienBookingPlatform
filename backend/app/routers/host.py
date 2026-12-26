from datetime import date

from fastapi import APIRouter
from sqlalchemy import func, select

from app.deps import DB, Host
from app.models import BOOKING_CONFIRMED, Booking, Listing
from app.routers.bookings import BOOKING_LOAD, booking_out
from app.schemas import BookingOut, HostStats, ListingCard
from app.services import card_query, to_card

router = APIRouter(prefix="/api/host", tags=["host"])


@router.get("/listings", response_model=list[ListingCard])
async def my_listings(host: Host, db: DB):
    rows = (await db.execute(card_query().where(Listing.host_id == host.id).order_by(Listing.created_at.desc()))).all()
    return [to_card(r) for r in rows]


@router.get("/bookings", response_model=list[BookingOut])
async def bookings_received(host: Host, db: DB):
    bookings = await db.scalars(
        select(Booking)
        .join(Listing, Listing.id == Booking.listing_id)
        .where(Listing.host_id == host.id)
        .options(*BOOKING_LOAD)
        .order_by(Booking.check_in.desc())
        .limit(200)
    )
    return [booking_out(b, include_guest=True) for b in bookings]


@router.get("/stats", response_model=HostStats)
async def stats(host: Host, db: DB):
    listings = await db.execute(
        select(func.count(), func.count().filter(Listing.is_active.is_(True))).where(Listing.host_id == host.id)
    )
    total_listings, active = listings.one()
    host_bookings = (
        select(Booking)
        .join(Listing, Listing.id == Booking.listing_id)
        .where(Listing.host_id == host.id, Booking.status == BOOKING_CONFIRMED)
        .subquery()
    )
    row = (
        await db.execute(
            select(
                func.count(),
                func.count().filter(host_bookings.c.check_in >= date.today()),
                # Hosts earn the stay price + cleaning fee; the service fee goes to the platform.
                func.coalesce(func.sum(host_bookings.c.total_price - host_bookings.c.service_fee), 0),
            ).select_from(host_bookings)
        )
    ).one()
    return HostStats(
        listings=total_listings,
        active_listings=active,
        total_bookings=row[0],
        upcoming_bookings=row[1],
        earnings=row[2],
    )
