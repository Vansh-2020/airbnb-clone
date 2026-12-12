# Wanderstay — Airbnb clone (SDE Fullstack Assignment)

A full-stack holiday-rental marketplace that recreates the Airbnb web experience: browse and search stays, filter,
view a listing, book dates with real availability checks, manage trips and wishlists, and — as a host — create, edit
and delete listings from a host dashboard.

| | |
|---|---|
| **Live demo** | `https://<your-frontend>.onrender.com` _(add after deploying)_ |
| **API** | `https://<your-api>.onrender.com/api/` |
| **Stack** | Next.js 16 (TypeScript, App Router, Tailwind CSS 4) · Django 6 + Django REST Framework · SQLite |

> **Demo login:** authentication is mocked (allowed by the brief). Click the profile menu → **Log in** and pick an
> account: **Arjun** or **Isha** (guests) or **Priya** or **Kabir** (hosts; Priya is a Superhost).

---

## Contents
1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Running locally](#running-locally)
4. [Architecture](#architecture)
5. [Database schema](#database-schema)
6. [API overview](#api-overview)
7. [Deployment](#deployment)
8. [Assumptions & trade-offs](#assumptions--trade-offs)
9. [Project structure](#project-structure)

---

## Features

### Core (must have)
| Brief requirement | Where it lives |
|---|---|
| **Home & search** — grid of cards (photo carousel, title, location, price, rating), search bar (location + dates + guests), category row, filters (price range with histogram, type of place, rooms & beds, property type, amenities, Superhost), infinite scroll | `/` · `components/explore/*`, `components/search/*` |
| **Listing detail** — photo mosaic + full-screen photo tour, description, amenities (grouped modal), host card, availability calendar with booked nights struck through, price breakdown, reviews with category scores, location map | `/rooms/[id]` · `components/listing/*` |
| **Booking flow** — date/guest validation, overlap prevention (client **and** server), checkout summary, mocked payment, confirmation, **My Trips** (upcoming / past / cancelled), cancellation that frees the dates | `/book/[id]`, `/trips` · `bookings/services.py` |
| **Host CRUD** — 8-step "create your listing" flow (type, location with map pin, basics, amenities, photos by URL **or upload**, title/description/category, price, review), edit any step, pause/unpause, delete, host dashboard with listings, reservations, earnings | `/host`, `/host/listings/new`, `/host/listings/[id]/edit` |
| **Airbnb experience** — sticky header with collapsing search, cards, galleries, date pickers, modals/bottom sheets, toasts, wishlist hearts | throughout |

### Placeholders ("Coming soon", as allowed)
Real payments (checkout is simulated, no card details collected), messaging, identity verification, Experiences /
Services tabs, language/currency picker.

### Extra: "Near me" and all-India coverage
- **Stays near you** — the **Near me** button (next to Filters) or the **Nearby** suggestion in the search bar asks the
  browser for the visitor's location (with their permission), then lists stays **closest first** with
  "54 km away" on each card and a "You are here" dot on the map. Coordinates are rounded to ~100 m before being put in
  the URL. The API computes distances in SQL with the spherical law of cosines (`listings/selectors.py → with_distance`)
  and accepts an optional `radius_km`.
- **Every Indian state and union territory** has 2–3 seeded stays (36 regions, 123 listings in total), from a houseboat
  on Dal Lake to a lagoon cottage in Lakshadweep.

### Bonus features implemented
- **Interactive map** with price pins on the explore page ("Show map"), hover-to-highlight, popups (Leaflet + OpenStreetMap, no API key)
- **Leave a review after a completed stay** (one review per booking, enforced by a DB constraint and API checks)
- **Superhost badges, "Guest favourite" badges and rating aggregation** (overall + 5 category averages)
- **Image upload** (stored on disk/volume, served from `/media/`; swap storage backend for S3/Cloudinary)
- **Responsive design** — phone layout with bottom tab bar, full-screen step-by-step search, swipeable photos, sticky reserve bar
- Shareable URLs: search, filters, dates and guests all live in the query string

---

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | **Next.js 16 + TypeScript**, Tailwind CSS 4, `date-fns`, `lucide-react`, `react-leaflet` | Required by the brief; Tailwind makes it quick to match Airbnb's spacing, radii and shadows |
| Backend | **Django 6 + Django REST Framework** | Mature ORM + migrations, admin panel for free, DRF serializers/viewsets keep the API small and consistent |
| Database | **SQLite** | Required by the brief; schema is portable to Postgres unchanged |
| Hosting | Render (two web services from `render.yaml`) | One Blueprint deploys both apps from the repo |

---

## Running locally

**Prerequisites:** Python 3.12+ and Node.js 20+.

```bash
# 1) Backend  →  http://localhost:8000
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed            # demo users, 123 listings, bookings and reviews
python manage.py runserver

# 2) Frontend  →  http://localhost:3000   (new terminal)
cd frontend
cp .env.example .env.local       # NEXT_PUBLIC_API_URL=http://localhost:8000
npm install
npm run dev
```

Useful extras:
- `python manage.py seed --reset` — wipe and re-create the demo data
- `python manage.py test` — 23 API tests (search filters, near-me distances, overlap rules, CRUD permissions, reviews, wishlist)
- `python manage.py createsuperuser` then visit `http://localhost:8000/admin/` to browse all tables
- `npm run lint` / `npm run build` in `frontend/`

---

## Architecture

```mermaid
flowchart LR
  B["Browser"]
  subgraph Render
    WEB["wanderstay-web<br/>Next.js app"]
    API["wanderstay-api<br/>Django + DRF<br/>accounts · listings · bookings"]
    DB[("SQLite")]
    MEDIA[["media/<br/>uploaded photos"]]
  end
  B -- "pages + JS" --> WEB
  B -- "fetch JSON · X-User-Id header" --> API
  API --> DB
  API --> MEDIA
  B -. "map tiles" .-> OSM[(OpenStreetMap)]
```

**Frontend.** The App Router provides the routes; each page renders a client component that talks to the API through
one typed client (`src/lib/api.ts`). Shared state is small and lives in two React contexts: `AuthContext` (current demo
user) and `ToastContext` (notifications). Search and filter state lives in the URL (`useSearchState`, `filters.ts`), so
results are shareable and survive refresh/back. Components are grouped by feature: `explore/`, `search/`, `listing/`,
`booking/`, `host/`, `map/`, `layout/`, `ui/` (primitives such as `Modal`, `Button`, `Counter`, `Avatar`, `SafeImage`).

**Backend.** Three Django apps with clear responsibilities:

| App | Responsibility |
|---|---|
| `accounts` | Custom `User` (guest/host flags, profile), mocked header authentication, `me` and `become-host` |
| `listings` | Categories, amenities, listings, photos, reviews, wishlist; search/filter query building (`selectors.py`); host CRUD; uploads |
| `bookings` | Reservations; all booking rules in `services.py` (pricing quote, overlap check, validation, create in a transaction) |

Business rules sit in `services.py`/`selectors.py`, not in views, so views stay thin and the rules are unit-tested.

**Authentication (mocked).** `accounts/authentication.py` reads an `X-User-Id` header and sets `request.user`. Every
permission check uses `request.user` (`IsAuthenticated`, `IsHost`, `IsListingOwnerOrReadOnly`), so moving to real
session/JWT auth means replacing only that class.

**Availability.** A stay is the half-open range `[check_in, check_out)`. Two stays clash when
`existing.check_in < new.check_out AND existing.check_out > new.check_in`, so back-to-back stays (check in on the day the
last guest leaves) are allowed. The same rule is used to (1) hide booked listings in date searches, (2) grey out
nights on calendars, (3) reject conflicting bookings — re-checked inside a DB transaction at creation time.

**Pricing.** `subtotal = nightly price × nights`, plus the listing's cleaning fee and a 14% guest service fee
(configurable in `settings.py`). Prices are copied onto the booking when it's made, so a host changing the price later
never changes what a guest already paid.

---

## Database schema

```mermaid
erDiagram
  USER ||--o{ LISTING : hosts
  USER ||--o{ BOOKING : makes
  USER ||--o{ REVIEW : writes
  USER ||--o{ WISHLIST_ITEM : saves
  CATEGORY ||--o{ LISTING : groups
  LISTING }o--o{ AMENITY : offers
  LISTING ||--o{ LISTING_IMAGE : has
  LISTING ||--o{ BOOKING : receives
  LISTING ||--o{ REVIEW : receives
  LISTING ||--o{ WISHLIST_ITEM : "saved in"
  BOOKING ||--o| REVIEW : "reviewed by"

  USER {
    int id PK
    string username UK
    string first_name
    bool is_host
    bool is_superhost
    string city
    string languages
    bool is_demo_account
  }
  LISTING {
    int id PK
    int host_id FK
    int category_id FK "nullable"
    string title
    text description
    enum property_type
    enum room_type
    string city
    string country
    decimal latitude
    decimal longitude
    int max_guests
    int bedrooms
    int beds
    decimal bathrooms
    decimal price_per_night
    decimal cleaning_fee
    bool is_active
  }
  LISTING_IMAGE {
    int id PK
    int listing_id FK
    string url
    int position
  }
  CATEGORY {
    int id PK
    string slug UK
    string name
    string icon
  }
  AMENITY {
    int id PK
    string name UK
    string icon
    enum group
  }
  BOOKING {
    int id PK
    int listing_id FK
    int guest_id FK
    date check_in
    date check_out
    int guests
    decimal nightly_price
    int nights
    decimal subtotal
    decimal cleaning_fee
    decimal service_fee
    decimal total_price
    enum status "confirmed | cancelled"
    string payment_reference
  }
  REVIEW {
    int id PK
    int listing_id FK
    int author_id FK
    int booking_id FK "unique, nullable"
    int rating "1-5"
    int cleanliness
    int accuracy
    int communication
    int location
    int value
    text comment
  }
  WISHLIST_ITEM {
    int id PK
    int user_id FK
    int listing_id FK
  }
```

Design notes:
- **Constraints in the database, not just code:** `check_out > check_in`, `guests >= 1`, rating 1–5, one review per
  booking (`OneToOne`), one wishlist row per user+listing (`UniqueConstraint`).
- **Indexes** for the hot queries: listings by `city`, `country`, `price_per_night`, `(is_active, -created_at)`; bookings
  by `(listing, status, check_in, check_out)` for the overlap check and `(guest, -check_in)` for My Trips.
- **Money** uses `DecimalField` (never floats). **Price snapshot** on `BOOKING` keeps history correct.
- **Ratings are computed, not stored**: averages/counts come from subqueries, so they can never drift out of sync.
- `ListingImage.position` keeps photo order (first photo = cover). The `listings_amenities` join table backs the M2M.
- Cancelling a booking sets `status=cancelled` (soft) so history is kept and dates are freed immediately.

---

## API overview

Base URL: `/api`. JSON in and out. Errors always look like `{"detail": "...", "errors": {"field": ["..."]}}`.
Send `X-User-Id: <id>` to act as a user. Lists are paginated as
`{count, page, page_size, total_pages, has_more, results}`.

| Method & path | Auth | Description |
|---|---|---|
| `GET /auth/users/` | – | Demo accounts for the login menu |
| `GET` / `PATCH /auth/me/` | user | Current user profile |
| `POST /auth/me/become-host/` | user | Switch on hosting |
| `GET /categories/` · `GET /amenities/` | – | Reference data |
| `GET /listings/` | – | Search + filters + pagination. Params: `location, check_in, check_out, guests, category, min_price, max_price, property_type (csv), room_type (csv), amenities (csv ids), bedrooms, beds, bathrooms, superhost, sort (recommended·price_asc·price_desc·rating·newest), near_lat, near_lng, radius_km (near-me: adds `distance_km`, nearest first), page, page_size` |
| `GET /listings/price-stats/` | – | Min/max + 24-bucket histogram for the price filter |
| `GET /listings/{id}/` | – | Listing detail (host profile, amenities, photos, rating breakdown) |
| `POST /listings/` | host | Create (`image_urls`, `amenity_ids`, `category_slug`, …) |
| `PATCH /listings/{id}/` · `DELETE /listings/{id}/` | owner | Update / delete (delete blocked while upcoming reservations exist) |
| `GET /listings/{id}/availability/` | – | Booked date ranges for calendars |
| `GET /listings/{id}/quote/?check_in&check_out&guests` | – | Price breakdown + `available` flag |
| `GET` / `POST /listings/{id}/reviews/` | – / guest | List reviews / review a completed stay |
| `GET /bookings/` · `POST /bookings/` | user | My trips / create booking (mock payment) |
| `GET /bookings/{id}/` · `POST /bookings/{id}/cancel/` | guest or host | Booking detail / cancel |
| `GET /host/listings/` | host | My listings with bookings + earnings stats |
| `GET /host/reservations/?listing=` | host | Reservations on my listings |
| `GET /wishlist/` · `POST /wishlist/` · `DELETE /wishlist/{listing_id}/` | user | Wishlist |
| `POST /uploads/` | host | Multipart image upload → `{url}` |
| `GET /health/` | – | Health check |

---

## Deployment

Both apps run on **Render** free web services, defined in [`render.yaml`](render.yaml).

1. Push this repo to GitHub (public).
2. Render dashboard → **New → Blueprint** → choose the repo. Render creates:
   - `wanderstay-api` (Python, root `backend/`, start `bash start.sh`): migrates, collects static files, seeds demo data
     and starts gunicorn. Check `https://<api>.onrender.com/api/health/`.
   - `wanderstay-web` (Node, root `frontend/`, `npm ci && npm run build`, `npm start`).
3. When asked for `NEXT_PUBLIC_API_URL`, enter the API's public URL (e.g. `https://wanderstay-api.onrender.com`).
   If Render gave the API a different URL, update the variable on `wanderstay-web` and redeploy it.
4. CORS already allows any `https://*.onrender.com` and `https://*.vercel.app` origin, and `ALLOWED_HOSTS` includes
   `.onrender.com`, so no other settings are needed.

Free-tier notes: services sleep after ~15 minutes idle (first request takes 30–60 s), and there is no persistent
disk, so the SQLite database and uploaded photos reset when the API restarts; the demo data is re-seeded
automatically. For persistence, use a paid instance with a disk mounted at `/data` and set
`SQLITE_PATH=/data/db.sqlite3` and `MEDIA_ROOT=/data/media` (see `backend/.env.example`). The same `start.sh` also works on
Railway (volume at `/data`), and the frontend can be deployed to Vercel with root directory `frontend`.

---

## Assumptions & trade-offs

- **Auth is mocked** with seeded demo accounts and an `X-User-Id` header (explicitly allowed). It is not secure and is
  isolated in one class so it can be replaced.
- **Payments are simulated:** confirming creates a real, persisted booking with a mock payment reference; no card
  data is collected.
- **Instant book:** bookings are confirmed immediately (no host approval step). Guests and hosts can cancel before
  check-in; cancelled bookings free the dates.
- **Currency is INR** and prices are per night for the whole listing (no per-guest pricing, weekend pricing or minimum
  stays). Stays are limited to 90 nights and one year ahead.
- **Seed photos** are Unsplash images referenced by URL (media can be mocked per the brief). If an image fails to load,
  a neutral placeholder is shown.
- **Branding:** the app is called *Wanderstay* with its own logo; layout, interaction patterns and visual language follow
  Airbnb as the brief asks, but no Airbnb trademarks or assets are used. Font is Nunito Sans (Airbnb Cereal is proprietary).
- **Deleting a listing** removes its photos, reviews and past bookings (cascade). It is blocked while upcoming
  reservations exist; hosts can pause a listing instead.
- **Maps** use OpenStreetMap tiles via Leaflet; geocoding is out of scope, so hosts drop a pin on the map.
- Listing pages are client-rendered against the API for simplicity; server rendering for SEO would be the next step.

---

## Project structure

```
backend/
  config/            settings, urls, pagination, error format
  accounts/          User model, mocked auth, me/become-host
  listings/          models, selectors (search), serializers, views, permissions, tests
    management/commands/seed.py, seed_data.py
  bookings/          Booking model, services (pricing/availability), views, tests
  start.sh           production start (migrate, collectstatic, seed, gunicorn)
frontend/
  src/app/           routes: /, rooms/[id], book/[id], trips, wishlists, host, host/listings/…, account
  src/components/    explore · search · listing · booking · host · map · layout · ui
  src/context/       AuthContext, ToastContext
  src/lib/           api client, types, formatting, URL search state, wishlist hook
docs/HOW_IT_WORKS.md walkthrough of the main flows (for the evaluation interview)
render.yaml          Render blueprint (API + web services)
```
