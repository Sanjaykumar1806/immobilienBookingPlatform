export type User = {
  id: number;
  email: string;
  full_name: string;
  avatar_url: string | null;
  is_host: boolean;
  created_at: string;
};

export type ListingCard = {
  id: number;
  title: string;
  property_type: string;
  city: string;
  country: string;
  price_per_night: string;
  monthly_price: string | null;
  max_guests: number;
  bedrooms: number;
  beds: number;
  cover_image: string | null;
  rating: number | null;
  review_count: number;
  is_active: boolean;
};

export type ListingImage = { id: number; url: string; position: number };

export type ListingDetail = {
  id: number;
  title: string;
  description: string;
  property_type: string;
  address: string;
  city: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  price_per_night: string;
  monthly_price: string | null;
  cleaning_fee: string;
  max_guests: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  min_nights: number;
  amenities: string[];
  is_active: boolean;
  created_at: string;
  host: { id: number; full_name: string; avatar_url: string | null; created_at: string };
  images: ListingImage[];
  rating: number | null;
  review_count: number;
};

export type Page<T> = { items: T[]; total: number; page: number; page_size: number };

export type DateRangeStr = { check_in: string; check_out: string };

export type Quote = {
  nights: number;
  nightly_rate: string;
  subtotal: string;
  cleaning_fee: string;
  service_fee: string;
  total: string;
  long_stay_discount: boolean;
};

export type Booking = {
  id: number;
  listing_id: number;
  check_in: string;
  check_out: string;
  guests: number;
  nightly_rate: string;
  cleaning_fee: string;
  service_fee: string;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: string;
  listing: { id: number; title: string; city: string; country: string; cover_image: string | null } | null;
  guest: { id: number; full_name: string; email: string } | null;
  has_review: boolean;
};

export type Review = {
  id: number;
  listing_id: number;
  rating: number;
  comment: string;
  created_at: string;
  author: { id: number; full_name: string; avatar_url: string | null };
};

export type HostStats = {
  listings: number;
  active_listings: number;
  upcoming_bookings: number;
  total_bookings: number;
  earnings: string;
};

export const PROPERTY_TYPES = [
  { value: "house", label: "House" },
  { value: "apartment", label: "Apartment" },
  { value: "villa", label: "Villa" },
  { value: "cabin", label: "Cabin" },
  { value: "cottage", label: "Cottage" },
  { value: "condo", label: "Condo" },
  { value: "loft", label: "Loft" },
  { value: "beach_house", label: "Beach house" },
] as const;

export const AMENITIES = [
  "Wifi", "Kitchen", "Air conditioning", "Heating", "Washer", "Dryer", "Free parking", "TV",
  "Workspace", "Pool", "Hot tub", "Gym", "BBQ grill", "Fireplace", "Balcony", "Garden",
  "Beach access", "Lake access", "Sea view", "Mountain view", "City view", "Elevator",
  "Pet friendly", "EV charger", "Breakfast",
];

// ---------- Immobilien ----------
export type OfferType = "buy" | "rent";

export type PropertyCard = {
  id: number;
  offer_type: OfferType;
  property_type: string;
  title: string;
  city: string;
  country: string;
  price: string;
  living_area: number;
  rooms: number;
  bedrooms: number;
  cover_image: string | null;
  created_at: string;
};

export type PropertyDetail = {
  id: number;
  offer_type: OfferType;
  property_type: string;
  title: string;
  description: string;
  address: string;
  postal_code: string | null;
  city: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  price: string;
  additional_costs: string | null;
  living_area: number;
  plot_area: number | null;
  rooms: number;
  bedrooms: number;
  bathrooms: number;
  floor: number | null;
  year_built: number | null;
  energy_class: string | null;
  available_from: string | null;
  features: string[];
  is_active: boolean;
  created_at: string;
  owner: { id: number; full_name: string; avatar_url: string | null };
  images: ListingImage[];
};

export const OFFER_TYPES = [
  { value: "buy", label: "Buy" },
  { value: "rent", label: "Rent" },
] as const;

export const REAL_ESTATE_TYPES = [
  { value: "apartment", label: "Apartment" },
  { value: "house", label: "House" },
  { value: "villa", label: "Villa" },
  { value: "penthouse", label: "Penthouse" },
  { value: "land", label: "Land" },
  { value: "commercial", label: "Commercial" },
] as const;
