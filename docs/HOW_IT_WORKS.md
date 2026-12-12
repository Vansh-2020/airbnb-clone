# How it works — walkthroughs for the evaluation interview

Use this to trace each flow from the click to the database. File paths are relative to the repo root.

## 1. Searching the explore page

1. The search bar (`frontend/src/components/search/SearchBar.tsx`) keeps a local `draft` of the search
   (location, check-in, check-out, adults/children/infants/pets).
2. **Search** calls `submit()` from `useSearchState` (`frontend/src/lib/useSearchState.ts`), which writes the draft into the
   URL: `/?location=Goa&check_in=2027-01-10&check_out=2027-01-14&adults=2`.
3. `Explore.tsx` reads the URL with `useSearchParams`, turns it into API params (`guests = adults + children`) and calls
   `api.listings()` → `GET /api/listings/?location=Goa&...&page=1&page_size=18`.
4. Django routes this to `ListingViewSet.list` (`backend/listings/views.py`), whose `get_queryset()` calls
   `search_listings()` in `backend/listings/selectors.py`. That function:
   - matches each comma-separated part of `location` against city/state/country/title,
   - removes listings with a clashing confirmed booking (`Exists` subquery with the overlap rule),
   - applies guests, category, price, type, room type, amenities (must have **all**), rooms/beds, superhost,
   - orders by the chosen sort.
5. `listings_with_stats()` adds `avg_rating`, `review_count` and `is_wishlisted` using subqueries (so joins added by
   filters can't inflate the counts). `ListingCardSerializer` shapes each card.
6. `StandardPagination` returns `has_more`; an `IntersectionObserver` on a sentinel `div` loads the next page when you
   scroll near the bottom (infinite scroll).

**Why the URL?** Results are shareable, survive refresh, and the back button works without extra state code.

## 1b. "Near me"

1. **Near me** (in `Explore.tsx`) or the **Nearby** suggestion (`SearchBar.tsx`, `MobileSearch.tsx`) calls
   `getCurrentPosition()` in `frontend/src/lib/geolocation.ts`, which wraps `navigator.geolocation` (the browser asks the
   visitor for permission; it only works over HTTPS).
2. The coordinates are rounded to 3 decimals (~100 m) and written to the URL as `near_lat` / `near_lng`.
3. `search_listings()` calls `with_distance()`, which annotates every listing with
   `distance_km = 6371 × acos(sin φ1·sin φ2 + cos φ1·cos φ2·cos(λ2 − λ1))` using Django database functions
   (`Sin`, `Cos`, `ACos`, `Radians`), clamping the cosine to [-1, 1] to avoid floating-point domain errors. Results are
   ordered nearest first unless the visitor picks another sort; `radius_km` optionally limits the distance.
4. Cards show "N km away", and the map adds a blue "You are here" dot and zooms to the closest stays.

## 2. Booking a stay

1. On `/rooms/[id]`, `ListingPage.tsx` loads the listing, reviews and `GET /availability/` (booked ranges).
2. `DateRangeCalendar.tsx` disables nights inside booked ranges. After you pick a check-in it also caps the check-out at
   the next booked start date, so you can't select a range that swallows someone else's booking.
3. `BookingCard.tsx` calls `GET /quote/?check_in&check_out&guests`. The backend (`bookings/services.py → quote()`)
   computes subtotal, cleaning fee, 14% service fee and total, and reports `available`.
4. **Reserve** → `/book/[id]?...` (`Checkout.tsx`). **Confirm and pay** → `POST /api/bookings/`.
5. `MyBookingsView.create` validates the payload, then `services.create_booking()`:
   - rejects inactive listings and booking your own listing,
   - `validate_stay()` — no past dates, check-out after check-in, max 90 nights, max one year ahead, guest limit,
   - inside `transaction.atomic()` re-checks overlaps, then saves the booking with a **price snapshot** and a mock
     payment reference.
6. The frontend redirects to `/trips?confirmed=<id>` and shows the confirmation banner.

**Overlap rule:** `existing.check_in < new.check_out AND existing.check_out > new.check_in` (half-open ranges), so a guest
can check in on the day the previous guest checks out. One function (`overlapping_bookings`) is reused everywhere.

**Race condition:** two people clicking at once — the re-check runs inside a transaction right before insert; SQLite
serialises writes, and on Postgres `select_for_update()` would lock the rows.

## 3. Host CRUD

- **Create:** `ListingForm.tsx` is an 8-step wizard. Each step validates on the client; **Publish** sends one
  `POST /api/listings/` with `image_urls`, `amenity_ids`, `category_slug`. `ListingWriteSerializer.create()` saves the
  listing, sets amenities and bulk-creates ordered `ListingImage` rows, all inside a transaction.
- **Photos:** paste a URL or upload. Uploads go to `POST /api/uploads/` (`ImageUploadView`), which checks type/size,
  saves to `MEDIA_ROOT` and returns a URL; that URL is then just another `image_url`.
- **Update:** `PATCH /api/listings/{id}/` with only the changed fields. Sending `image_urls` replaces the photo list.
- **Delete:** `DELETE /api/listings/{id}/` — `perform_destroy()` blocks it while upcoming reservations exist.
- **Permissions:** `IsHost` for create/upload, `IsListingOwnerOrReadOnly` for edit/delete (object-level check
  `obj.host_id == request.user.id`).
- **Dashboard:** `GET /api/host/listings/` adds upcoming/total bookings and earnings per listing with one grouped
  aggregate query; `GET /api/host/reservations/` lists bookings on the host's listings.

## 4. Mocked auth

`AuthContext.tsx` stores the chosen demo user's id in `localStorage`; `api.ts` sends it as `X-User-Id`.
`MockHeaderAuthentication` turns it into `request.user`. To add real auth, replace that one class (e.g. with JWT) —
nothing else changes because every view uses `request.user`.

## 5. Likely questions

| Question | Short answer |
|---|---|
| Why Django + DRF? | ORM + migrations + admin out of the box; serializers validate input; viewsets/routers give consistent REST URLs. |
| Why store prices on the booking? | So host price changes never alter past/confirmed bookings (price snapshot). |
| How are ratings calculated? | Live `Avg`/`Count` subqueries over reviews; not stored, so never stale. |
| How do you stop double booking? | Calendar blocks booked nights; quote endpoint reports availability; create re-checks inside a transaction. |
| Why `DecimalField` for money? | Floats can't represent many decimals exactly (0.1 + 0.2 ≠ 0.3). |
| What would you change for production? | Real auth (JWT/sessions), Postgres, object storage for photos, server rendering for SEO, rate limiting, payment provider webhooks. |
| How is the frontend organised? | Routes in `app/`, feature folders in `components/`, one typed API client, two small contexts, URL as search state. |
| How does Near me work? | Browser Geolocation API → rounded lat/lng in the URL → distance computed in SQL (law of cosines) and sorted. |
| How did you test it? | 23 Django API tests (`python manage.py test`) for filters, overlap rules, CRUD permissions, reviews and wishlist; plus manual end-to-end runs. |
