/**
 * Thin client for the Django REST API.
 *
 * Auth is mocked: the selected demo account's id is kept in localStorage and sent
 * as the `X-User-Id` header (see backend accounts/authentication.py).
 */
import type {
  Amenity, Booking, Category, HostListing, ListingCard, ListingDetail, ListingPayload,
  Paginated, PriceStats, Quote, Review, User, DateRange,
} from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");
const USER_KEY = "wanderstay:user-id";

export function getStoredUserId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(USER_KEY);
  } catch {
    return null;
  }
}

export function setStoredUserId(id: number | null) {
  try {
    if (id === null) window.localStorage.removeItem(USER_KEY);
    else window.localStorage.setItem(USER_KEY, String(id));
  } catch {
    /* storage can be unavailable (private mode); auth then lasts for the tab only */
  }
}

export class ApiError extends Error {
  status: number;
  errors: Record<string, unknown>;
  constructor(status: number, detail: string, errors: Record<string, unknown> = {}) {
    super(detail);
    this.status = status;
    this.errors = errors;
  }
  /** First message for a form field, if the API sent one. */
  field(name: string): string | undefined {
    const value = this.errors[name];
    if (Array.isArray(value) && value.length) return String(value[0]);
    return undefined;
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

function withQuery(path: string, query?: Query) {
  if (!query) return path;
  const params = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") params.set(k, String(v));
  });
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

async function request<T>(path: string, options: RequestInit & { query?: Query } = {}): Promise<T> {
  const { query, headers, ...init } = options;
  const userId = getStoredUserId();
  const isForm = typeof FormData !== "undefined" && init.body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${withQuery(path, query)}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(isForm || !init.body ? {} : { "Content-Type": "application/json" }),
        ...(userId ? { "X-User-Id": userId } : {}),
        ...headers,
      },
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data.detail || `Request failed (${res.status})`, data.errors || {});
  }
  return data as T;
}

const json = (body: unknown) => JSON.stringify(body);

export const api = {
  // accounts
  demoUsers: () => request<User[]>("/auth/users/"),
  me: () => request<User>("/auth/me/"),
  becomeHost: () => request<User>("/auth/me/become-host/", { method: "POST" }),

  // catalogue
  categories: () => request<Category[]>("/categories/"),
  amenities: () => request<Amenity[]>("/amenities/"),
  listings: (query: Query) => request<Paginated<ListingCard>>("/listings/", { query }),
  priceStats: (query: Query) => request<PriceStats>("/listings/price-stats/", { query }),
  listing: (id: number | string) => request<ListingDetail>(`/listings/${id}/`),
  availability: (id: number | string) =>
    request<{ listing_id: number; booked: DateRange[] }>(`/listings/${id}/availability/`),
  quote: (id: number | string, query: { check_in: string; check_out: string; guests: number }) =>
    request<Quote>(`/listings/${id}/quote/`, { query }),
  reviews: (id: number | string, page = 1) =>
    request<Paginated<Review>>(`/listings/${id}/reviews/`, { query: { page, page_size: 24 } }),
  createReview: (id: number | string, body: Partial<Review> & { booking_id: number }) =>
    request<Review>(`/listings/${id}/reviews/`, { method: "POST", body: json(body) }),

  // bookings
  myBookings: () => request<Booking[]>("/bookings/"),
  booking: (id: number | string) => request<Booking>(`/bookings/${id}/`),
  createBooking: (body: { listing_id: number; check_in: string; check_out: string; guests: number }) =>
    request<Booking>("/bookings/", { method: "POST", body: json(body) }),
  cancelBooking: (id: number) => request<Booking>(`/bookings/${id}/cancel/`, { method: "POST" }),

  // wishlist
  wishlist: () => request<ListingCard[]>("/wishlist/"),
  addToWishlist: (listingId: number) =>
    request<{ listing_id: number }>("/wishlist/", { method: "POST", body: json({ listing_id: listingId }) }),
  removeFromWishlist: (listingId: number) => request<void>(`/wishlist/${listingId}/`, { method: "DELETE" }),

  // host
  hostListings: () => request<HostListing[]>("/host/listings/"),
  hostReservations: (listingId?: number) =>
    request<Booking[]>("/host/reservations/", { query: { listing: listingId } }),
  createListing: (body: ListingPayload) =>
    request<ListingDetail>("/listings/", { method: "POST", body: json(body) }),
  updateListing: (id: number, body: Partial<ListingPayload>) =>
    request<ListingDetail>(`/listings/${id}/`, { method: "PATCH", body: json(body) }),
  deleteListing: (id: number) => request<void>(`/listings/${id}/`, { method: "DELETE" }),
  uploadImage: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<{ url: string }>("/uploads/", { method: "POST", body: form });
  },
};
