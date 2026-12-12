// Shapes returned by the Django REST API (see backend/*/serializers.py).

export interface User {
  id: number;
  username: string;
  name: string;
  first_name: string;
  last_name: string;
  email: string;
  avatar_url: string;
  is_host: boolean;
  is_superhost: boolean;
  bio: string;
  city: string;
  languages: string;
}

export interface UserSummary {
  id: number;
  name: string;
  avatar_url: string;
  is_host: boolean;
  is_superhost: boolean;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  icon: string;
}

export interface Amenity {
  id: number;
  name: string;
  icon: string;
  group: "essentials" | "features" | "location" | "safety";
}

export type PropertyType =
  | "house" | "apartment" | "villa" | "cabin" | "guesthouse" | "hotel" | "cottage" | "tiny_home";
export type RoomType = "entire" | "private" | "shared";

export interface ListingCard {
  id: number;
  title: string;
  city: string;
  state: string;
  country: string;
  latitude: string | null;
  longitude: string | null;
  /** Only set when searching "near me". */
  distance_km: number | null;
  property_type: PropertyType;
  property_type_label: string;
  room_type: RoomType;
  category: string | null;
  price_per_night: string;
  max_guests: number;
  bedrooms: number;
  beds: number;
  images: string[];
  host_is_superhost: boolean;
  avg_rating: number | null;
  review_count: number;
  is_wishlisted: boolean;
  is_guest_favourite: boolean;
  created_at: string;
}

export interface HostListing extends ListingCard {
  is_active: boolean;
  upcoming_bookings: number;
  total_bookings: number;
  earnings: number;
}

export interface HostProfile {
  id: number;
  name: string;
  avatar_url: string;
  is_superhost: boolean;
  bio: string;
  city: string;
  languages: string;
  response_rate: number;
  joined: string;
  listing_count: number;
  review_count: number;
  rating: number | null;
}

export interface ListingImage {
  id: number;
  url: string;
  caption: string;
  position: number;
}

export interface RatingBreakdown {
  cleanliness?: number;
  accuracy?: number;
  communication?: number;
  location?: number;
  value?: number;
}

export interface ListingDetail {
  id: number;
  title: string;
  description: string;
  property_type: PropertyType;
  property_type_label: string;
  room_type: RoomType;
  room_type_label: string;
  category: Category | null;
  address: string;
  city: string;
  state: string;
  country: string;
  latitude: string | null;
  longitude: string | null;
  max_guests: number;
  bedrooms: number;
  beds: number;
  bathrooms: string;
  price_per_night: string;
  cleaning_fee: string;
  images: ListingImage[];
  amenities: Amenity[];
  host: HostProfile;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  avg_rating: number | null;
  review_count: number;
  is_wishlisted: boolean;
  is_guest_favourite: boolean;
  rating_breakdown: RatingBreakdown | null;
}

export interface Review {
  id: number;
  author: UserSummary;
  rating: number;
  cleanliness: number;
  accuracy: number;
  communication: number;
  location: number;
  value: number;
  comment: string;
  created_at: string;
  stay_month: string;
}

export interface DateRange {
  start: string; // YYYY-MM-DD, inclusive
  end: string; // YYYY-MM-DD, exclusive (check-out day)
}

export interface Quote {
  available: boolean;
  nightly_price: number;
  nights: number;
  subtotal: number;
  cleaning_fee: number;
  service_fee: number;
  taxes: number;
  total_price: number;
}

export type Timeline = "upcoming" | "current" | "past" | "cancelled";

export interface Booking {
  id: number;
  listing: {
    id: number;
    title: string;
    city: string;
    state: string;
    country: string;
    image: string | null;
    host_name: string;
    property_type: PropertyType;
  };
  guest: UserSummary;
  check_in: string;
  check_out: string;
  guests: number;
  nightly_price: string;
  nights: number;
  subtotal: string;
  cleaning_fee: string;
  service_fee: string;
  taxes: string;
  total_price: string;
  status: "confirmed" | "cancelled";
  payment_reference: string;
  created_at: string;
  cancelled_at: string | null;
  timeline: Timeline;
  can_review: boolean;
  has_review: boolean;
}

export interface Paginated<T> {
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
  has_more: boolean;
  results: T[];
}

export interface PriceStats {
  min: number;
  max: number;
  histogram: number[];
}

export interface ListingPayload {
  title: string;
  description: string;
  property_type: PropertyType;
  room_type: RoomType;
  category_slug: string | null;
  address: string;
  city: string;
  state: string;
  country: string;
  latitude: string | null;
  longitude: string | null;
  max_guests: number;
  bedrooms: number;
  beds: number;
  bathrooms: string;
  price_per_night: string;
  cleaning_fee: string;
  amenity_ids: number[];
  image_urls: string[];
  is_active: boolean;
}
