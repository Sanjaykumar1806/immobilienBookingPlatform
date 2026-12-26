"""Demo data so the portal looks alive on first run. Runs only when the database is empty."""

from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import (
    BOOKING_CONFIRMED,
    Booking,
    Listing,
    ListingImage,
    Property,
    PropertyImage,
    Review,
    User,
)
from app.security import hash_password
from app.services import quote_stay


def img(photo_id: str) -> str:
    return f"https://images.unsplash.com/{photo_id}?auto=format&fit=crop&w=1400&q=80"


PHOTOS = [
    "photo-1564013799919-ab600027ffc6",
    "photo-1600596542815-ffad4c1539a9",
    "photo-1600585154340-be6161a56a0c",
    "photo-1613490493576-7fde63acd811",
    "photo-1512917774080-9991f1c4c750",
    "photo-1580587771525-78b9dba3b914",
    "photo-1568605114967-8130f3a36994",
    "photo-1570129477492-45c003edd2be",
    "photo-1502672260266-1c1ef2d93688",
    "photo-1522708323590-d24dbb6b0267",
    "photo-1493809842364-78817add7ffb",
    "photo-1505691938895-1758d7feb511",
    "photo-1499793983690-e29da59ef1c2",
    "photo-1449844908441-8829872d2607",
    "photo-1510798831971-661eb04b3739",
    "photo-1542718610-a1d656d1884c",
]

COMMON = ["Wifi", "Kitchen", "Air conditioning", "Washer", "Free parking", "TV", "Workspace"]

LISTINGS = [
    ("Oceanfront villa with infinity pool", "villa", "Malibu", "United States", 34.03, -118.78, 650, 15000, 180, 8, 4, 5, 4, ["Pool", "Beach access", "Hot tub", "BBQ grill"]),
    ("Modern glass house in the hills", "house", "Los Angeles", "United States", 34.10, -118.33, 420, 9800, 120, 6, 3, 3, 3, ["Pool", "Gym", "City view"]),
    ("Sunny loft near the Old Port", "loft", "Lisbon", "Portugal", 38.71, -9.14, 140, 3200, 45, 3, 1, 2, 1, ["Balcony", "Elevator"]),
    ("Cozy alpine cabin with fireplace", "cabin", "Zermatt", "Switzerland", 46.02, 7.75, 310, 7200, 90, 5, 2, 3, 2, ["Fireplace", "Ski-in/ski-out", "Mountain view"]),
    ("Whitewashed cliffside suite", "villa", "Santorini", "Greece", 36.46, 25.38, 380, None, 60, 2, 1, 1, 1, ["Hot tub", "Sea view", "Breakfast"]),
    ("Stylish apartment in Le Marais", "apartment", "Paris", "France", 48.86, 2.36, 210, 4900, 60, 4, 2, 2, 1, ["Elevator", "City view"]),
    ("Tropical beach house steps from sand", "beach_house", "Bali", "Indonesia", -8.65, 115.13, 190, 4200, 40, 6, 3, 4, 3, ["Pool", "Beach access", "Garden"]),
    ("Lakeside cottage with private dock", "cottage", "Lake Como", "Italy", 45.99, 9.26, 275, 6400, 70, 4, 2, 2, 2, ["Lake access", "Kayaks", "Garden"]),
    ("Minimalist condo with skyline views", "condo", "Dubai", "United Arab Emirates", 25.20, 55.27, 230, 5200, 50, 4, 2, 2, 2, ["Pool", "Gym", "City view"]),
    ("Restored farmhouse among the vineyards", "house", "Tuscany", "Italy", 43.35, 11.03, 340, 7900, 100, 10, 5, 6, 3, ["Pool", "Garden", "Wine cellar", "BBQ grill"]),
    ("Forest A-frame retreat", "cabin", "Asheville", "United States", 35.60, -82.55, 165, 3600, 55, 4, 2, 2, 1, ["Fireplace", "Hot tub", "Mountain view"]),
    ("Bright studio for remote workers", "apartment", "Barcelona", "Spain", 41.39, 2.17, 95, 1900, 30, 2, 0, 1, 1, ["Balcony", "Fast wifi"]),
]

REVIEWS = [
    (5, "Absolutely stunning place. Photos don't do it justice, and the host was incredibly responsive."),
    (5, "Perfect location, spotless and beautifully designed. We'd love to come back!"),
    (4, "Great stay overall. A few small things could be improved but we really enjoyed it."),
    (5, "One of the best vacation homes we've stayed in. Highly recommend."),
    (4, "Comfortable, quiet and well equipped. Check-in was easy."),
]


async def seed(db: AsyncSession) -> None:
    if not await db.scalar(select(func.count(User.id))):
        await seed_stays(db)
    if not await db.scalar(select(func.count(Property.id))):
        await seed_properties(db)


async def seed_stays(db: AsyncSession) -> None:

    pw = hash_password("password123")
    host = User(email="host@demo.com", hashed_password=pw, full_name="Alex Morgan", is_host=True,
                avatar_url="https://i.pravatar.cc/150?img=12")
    guests = [
        User(email="guest@demo.com", hashed_password=pw, full_name="Jamie Lee", avatar_url="https://i.pravatar.cc/150?img=32"),
        User(email="sam@demo.com", hashed_password=pw, full_name="Sam Patel", avatar_url="https://i.pravatar.cc/150?img=53"),
        User(email="maria@demo.com", hashed_password=pw, full_name="Maria Garcia", avatar_url="https://i.pravatar.cc/150?img=47"),
    ]
    db.add_all([host, *guests])
    await db.flush()

    listings: list[Listing] = []
    for i, (title, ptype, city, country, lat, lng, price, monthly, cleaning, max_g, bedrooms, beds, baths, extra) in enumerate(LISTINGS):
        listing = Listing(
            host_id=host.id,
            title=title,
            description=(
                f"Welcome to our {ptype.replace('_', ' ')} in {city}! "
                "Thoughtfully designed for relaxation, this home blends comfort with style. "
                "Enjoy bright living spaces, a fully equipped kitchen and peaceful bedrooms with premium linens. "
                "Whether you're here for a weekend escape or a month-long stay, you'll feel right at home."
            ),
            property_type=ptype,
            address=f"{10 + i} Sample Street",
            city=city,
            country=country,
            latitude=lat,
            longitude=lng,
            price_per_night=Decimal(price),
            monthly_price=Decimal(monthly) if monthly else None,
            cleaning_fee=Decimal(cleaning),
            max_guests=max_g,
            bedrooms=bedrooms,
            beds=beds,
            bathrooms=baths,
            min_nights=2 if price > 300 else 1,
            amenities=COMMON + extra,
        )
        listing.images = [
            ListingImage(url=img(PHOTOS[(i * 3 + k) % len(PHOTOS)]), position=k) for k in range(5)
        ]
        listings.append(listing)
    db.add_all(listings)
    await db.flush()

    # Past stays with reviews, plus a few upcoming bookings so calendars show blocked dates.
    today = date.today()
    for i, listing in enumerate(listings):
        for j in range(1 + i % 3):
            guest = guests[(i + j) % len(guests)]
            check_in = today - timedelta(days=60 + 15 * j + i)
            check_out = check_in + timedelta(days=4)
            q = quote_stay(listing, check_in, check_out)
            b = Booking(listing_id=listing.id, guest_id=guest.id, check_in=check_in, check_out=check_out,
                        guests=2, nightly_rate=q.nightly_rate, cleaning_fee=q.cleaning_fee,
                        service_fee=q.service_fee, total_price=q.total, status=BOOKING_CONFIRMED)
            db.add(b)
            await db.flush()
            rating, comment = REVIEWS[(i + j) % len(REVIEWS)]
            db.add(Review(listing_id=listing.id, booking_id=b.id, author_id=guest.id, rating=rating, comment=comment))

        check_in = today + timedelta(days=10 + i * 2)
        check_out = check_in + timedelta(days=3 + i % 4)
        q = quote_stay(listing, check_in, check_out)
        db.add(Booking(listing_id=listing.id, guest_id=guests[i % len(guests)].id, check_in=check_in,
                       check_out=check_out, guests=2, nightly_rate=q.nightly_rate, cleaning_fee=q.cleaning_fee,
                       service_fee=q.service_fee, total_price=q.total, status=BOOKING_CONFIRMED))
    await db.commit()


# (title, offer, type, city, postal code, country, lat, lng, price, extra costs, m², plot m², rooms, bedrooms, baths, floor, year, energy, features)
PROPERTIES = [
    ("Bright 3-room flat with balcony in Prenzlauer Berg", "rent", "apartment", "Berlin", "10437", "Germany", 52.54, 13.42, 1650, 280, 82, None, 3, 2, 1, 3, 1908, "C", ["Balcony", "Fitted kitchen", "Elevator", "Cellar"]),
    ("Renovated Altbau apartment near the Alster", "buy", "apartment", "Hamburg", "20249", "Germany", 53.58, 10.00, 685000, 390, 96, None, 3.5, 2, 1, 2, 1912, "D", ["Balcony", "Parquet floors", "Cellar", "Bike storage"]),
    ("Family house with garden in Munich-Pasing", "buy", "house", "Munich", "81241", "Germany", 48.15, 11.46, 1490000, None, 165, 420, 6, 4, 2, None, 2004, "B", ["Garden", "Garage", "Fireplace", "Guest WC", "Underfloor heating"]),
    ("Penthouse with roof terrace and skyline views", "buy", "penthouse", "Frankfurt", "60311", "Germany", 50.11, 8.68, 1250000, 620, 140, None, 4, 3, 2, 12, 2019, "A", ["Roof terrace", "Elevator", "Underground parking", "Smart home"]),
    ("Modern studio for professionals, fully furnished", "rent", "apartment", "Cologne", "50672", "Germany", 50.94, 6.94, 890, 160, 34, None, 1, 0, 1, 4, 2016, "B", ["Furnished", "Elevator", "Fitted kitchen"]),
    ("Detached villa with pool on Lake Starnberg", "buy", "villa", "Starnberg", "82319", "Germany", 47.99, 11.34, 3950000, None, 310, 1400, 9, 5, 4, None, 1998, "C", ["Pool", "Lake view", "Garden", "Double garage", "Sauna"]),
    ("Terraced house close to the Neckar", "rent", "house", "Heidelberg", "69120", "Germany", 49.41, 8.69, 2400, 320, 128, 180, 5, 3, 2, None, 2010, "B", ["Garden", "Terrace", "Parking space", "Guest WC"]),
    ("Building plot in a quiet residential area", "buy", "land", "Potsdam", "14469", "Germany", 52.42, 13.04, 420000, None, 0, 780, 0, 0, 0, None, None, None, ["Fully serviced", "Building permit possible"]),
    ("Office loft with open-plan floor in Mitte", "rent", "commercial", "Berlin", "10115", "Germany", 52.53, 13.39, 4800, 900, 240, None, 6, 0, 2, 2, 1925, "D", ["Elevator", "Kitchenette", "Fibre internet"]),
    ("Lakeside apartment with private jetty access", "rent", "apartment", "Konstanz", "78462", "Germany", 47.66, 9.18, 1950, 300, 98, None, 3, 2, 2, 1, 2014, "A", ["Lake view", "Terrace", "Underground parking", "Elevator"]),
    ("Charming townhouse in the old town", "buy", "house", "Vienna", "1070", "Austria", 48.20, 16.35, 1180000, None, 150, 90, 5, 3, 2, None, 1890, "D", ["Courtyard", "Cellar", "High ceilings"]),
    ("New-build 2-room flat, ready to move in", "buy", "apartment", "Leipzig", "04109", "Germany", 51.34, 12.37, 329000, 240, 61, None, 2, 1, 1, 5, 2024, "A+", ["Balcony", "Elevator", "Underfloor heating", "Bike storage"]),
]


async def seed_properties(db: AsyncSession) -> None:
    owner = await db.scalar(select(User).where(User.is_host.is_(True)).order_by(User.id).limit(1))
    if not owner:
        return
    today = date.today()
    props: list[Property] = []
    for i, (title, offer, ptype, city, postal, country, lat, lng, price, extra, area, plot, rooms, beds, baths,
            floor, year, energy, features) in enumerate(PROPERTIES):
        prop = Property(
            owner_id=owner.id,
            offer_type=offer,
            property_type=ptype,
            title=title,
            description=(
                f"This {ptype} in {city} is offered {'for sale' if offer == 'buy' else 'for long-term rent'}. "
                "It is well kept, with a sensible layout and good light throughout. "
                "Shops, schools and public transport are within walking distance. "
                "Viewings can be arranged at short notice: send an inquiry and the owner will get back to you."
            ),
            address=f"{20 + i} Example Strasse",
            postal_code=postal,
            city=city,
            country=country,
            latitude=lat,
            longitude=lng,
            price=Decimal(price),
            additional_costs=Decimal(extra) if extra else None,
            living_area=area,
            plot_area=plot,
            rooms=rooms,
            bedrooms=beds,
            bathrooms=baths,
            floor=floor,
            year_built=year,
            energy_class=energy,
            available_from=today + timedelta(days=14 + 7 * (i % 6)) if offer == "rent" else None,
            features=features,
        )
        prop.images = [
            PropertyImage(url=img(PHOTOS[(i * 5 + k) % len(PHOTOS)]), position=k) for k in range(5)
        ]
        props.append(prop)
    db.add_all(props)
    await db.commit()
