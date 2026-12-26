from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, HttpUrl

PropertyType = Literal["house", "apartment", "villa", "cabin", "cottage", "condo", "loft", "beach_house"]


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- Auth / users ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=1, max_length=120)
    is_host: bool = False


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(ORM):
    id: int
    email: EmailStr
    full_name: str
    avatar_url: str | None
    is_host: bool
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class UserUpdate(BaseModel):
    full_name: str | None = Field(None, min_length=1, max_length=120)
    avatar_url: str | None = None
    is_host: bool | None = None


class HostOut(ORM):
    id: int
    full_name: str
    avatar_url: str | None
    created_at: datetime


# ---------- Listings ----------
class ListingBase(BaseModel):
    title: str = Field(min_length=5, max_length=150)
    description: str = Field(min_length=20)
    property_type: PropertyType
    address: str = Field(max_length=255)
    city: str = Field(max_length=100)
    country: str = Field(max_length=100)
    latitude: float | None = Field(None, ge=-90, le=90)
    longitude: float | None = Field(None, ge=-180, le=180)
    price_per_night: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    monthly_price: Decimal | None = Field(None, gt=0, max_digits=10, decimal_places=2)
    cleaning_fee: Decimal = Field(Decimal("0"), ge=0, max_digits=10, decimal_places=2)
    max_guests: int = Field(ge=1, le=50)
    bedrooms: int = Field(ge=0, le=50)
    beds: int = Field(ge=1, le=100)
    bathrooms: int = Field(ge=0, le=50)
    min_nights: int = Field(1, ge=1, le=365)
    amenities: list[str] = Field(default_factory=list, max_length=60)


class ListingCreate(ListingBase):
    image_urls: list[HttpUrl] = Field(default_factory=list, max_length=20)


class ListingUpdate(BaseModel):
    title: str | None = Field(None, min_length=5, max_length=150)
    description: str | None = Field(None, min_length=20)
    property_type: PropertyType | None = None
    address: str | None = None
    city: str | None = None
    country: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    price_per_night: Decimal | None = Field(None, gt=0)
    monthly_price: Decimal | None = Field(None, gt=0)
    cleaning_fee: Decimal | None = Field(None, ge=0)
    max_guests: int | None = Field(None, ge=1, le=50)
    bedrooms: int | None = Field(None, ge=0, le=50)
    beds: int | None = Field(None, ge=1, le=100)
    bathrooms: int | None = Field(None, ge=0, le=50)
    min_nights: int | None = Field(None, ge=1, le=365)
    amenities: list[str] | None = None
    is_active: bool | None = None


class ImageOut(ORM):
    id: int
    url: str
    position: int


class ListingCard(BaseModel):
    id: int
    title: str
    property_type: str
    city: str
    country: str
    price_per_night: Decimal
    monthly_price: Decimal | None
    max_guests: int
    bedrooms: int
    beds: int
    cover_image: str | None
    rating: float | None
    review_count: int
    is_active: bool


class ListingDetail(ListingBase, ORM):
    id: int
    is_active: bool
    created_at: datetime
    host: HostOut
    images: list[ImageOut]
    rating: float | None = None
    review_count: int = 0


class Page[T](BaseModel):
    items: list[T]
    total: int
    page: int
    page_size: int


class DateRange(BaseModel):
    check_in: date
    check_out: date


class Quote(BaseModel):
    nights: int
    nightly_rate: Decimal
    subtotal: Decimal
    cleaning_fee: Decimal
    service_fee: Decimal
    total: Decimal
    long_stay_discount: bool


# ---------- Bookings ----------
class BookingCreate(BaseModel):
    listing_id: int
    check_in: date
    check_out: date
    guests: int = Field(ge=1)


class BookingListing(BaseModel):
    id: int
    title: str
    city: str
    country: str
    cover_image: str | None


class BookingGuest(ORM):
    id: int
    full_name: str
    email: EmailStr


class BookingOut(ORM):
    id: int
    listing_id: int
    check_in: date
    check_out: date
    guests: int
    nightly_rate: Decimal
    cleaning_fee: Decimal
    service_fee: Decimal
    total_price: Decimal
    status: str
    created_at: datetime
    listing: BookingListing | None = None
    guest: BookingGuest | None = None
    has_review: bool = False


# ---------- Reviews ----------
class ReviewCreate(BaseModel):
    booking_id: int
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=5, max_length=2000)


class ReviewAuthor(ORM):
    id: int
    full_name: str
    avatar_url: str | None


class ReviewOut(ORM):
    id: int
    listing_id: int
    rating: int
    comment: str
    created_at: datetime
    author: ReviewAuthor


class HostStats(BaseModel):
    listings: int
    active_listings: int
    upcoming_bookings: int
    total_bookings: int
    earnings: Decimal


# ---------- Immobilien ----------
OfferType = Literal["buy", "rent"]
RealEstateType = Literal["apartment", "house", "villa", "penthouse", "land", "commercial"]


class PropertyOwner(ORM):
    id: int
    full_name: str
    avatar_url: str | None


class PropertyCard(BaseModel):
    id: int
    offer_type: OfferType
    property_type: str
    title: str
    city: str
    country: str
    price: Decimal
    living_area: float
    rooms: float
    bedrooms: int
    cover_image: str | None
    created_at: datetime


class PropertyDetail(ORM):
    id: int
    offer_type: OfferType
    property_type: str
    title: str
    description: str
    address: str
    postal_code: str | None
    city: str
    country: str
    latitude: float | None
    longitude: float | None
    price: Decimal
    additional_costs: Decimal | None
    living_area: float
    plot_area: float | None
    rooms: float
    bedrooms: int
    bathrooms: int
    floor: int | None
    year_built: int | None
    energy_class: str | None
    available_from: date | None
    features: list[str]
    is_active: bool
    created_at: datetime
    owner: PropertyOwner
    images: list[ImageOut]


class InquiryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    phone: str | None = Field(None, max_length=40)
    message: str = Field(min_length=10, max_length=4000)


class InquiryOut(ORM):
    id: int
    property_id: int
    created_at: datetime
