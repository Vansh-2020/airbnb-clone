# Wanderstay — Airbnb clone (SDE Fullstack Assignment)

Wanderstay is a website like Airbnb. Guests can find and book places to stay. Hosts can add and manage their own places.

| | |
|---|---|
| **Live demo** | https://wanderstay.in |
| **API** | https://wanderstay-api.onrender.com |
| **Stack** | Next.js 16 (TypeScript, App Router, Tailwind CSS 4) · Django 6 + Django REST Framework · SQLite |

> **Storage & hosting:** [`render.yaml`](render.yaml) configures `wanderstay-api` on Render's Starter plan with a
> persistent disk mounted at `/data` (`SQLITE_PATH=/data/db.sqlite3`, `MEDIA_ROOT=/data/media`) so listings, bookings,
> and uploaded photos survive restarts and redeploys. Optional Cloudinary or S3/R2 storage can also be enabled via
> environment variables (see [`backend/.env.example`](backend/.env.example)).

## Try it in two minutes

Sign-in is mocked (allowed by the brief). Open the profile menu → **Log in** and pick an account:
**Arjun** or **Isha** (guests), **Priya** or **Kabir** (hosts; Priya is a Superhost).

1. **Search:** pick a location, dates and guests, then try the category row and **Filters**.
2. **Book** (as Arjun): open a stay, choose dates, confirm the mock checkout and check **My Trips**.
3. **Overlap check:** try to book the same dates again. It is refused.
4. **Host** (as Priya): open the host dashboard, then create, edit and delete a listing.
5. **Near me:** click **Near me** and allow location access to see the closest stays first.

For a walkthrough of how the main flows work in code, see [`docs/HOW_IT_WORKS.md`](docs/HOW_IT_WORKS.md).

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

**For guests**
- Search by place, dates and number of guests
- Filter by price, type of place, rooms and amenities
- See photos, details, reviews, a calendar and the total price
- Book a stay with a mock payment (no real money)
- See and cancel bookings in **My Trips**
- Save favourite places to a wishlist
- Leave a review after a completed stay

**For hosts**
- Add, edit, pause and delete listings
- See bookings and earnings on a dashboard
- Add photos by link or upload

**Extras**
- **Near me:** shows the closest stays first
- Places in every Indian state and union territory (123 seeded listings)
- Map with prices (supports dark mode)
- Superhost and "Guest favourite" badges
- **Dark mode:** automatic OS preference detection + manual toggle in header, menu, footer, and account page
- **Mobile responsive:** bottom tab bar, step-by-step mobile search, and phone-friendly layouts without altering desktop
- **Fast media & cloud uploads:** resized on-demand thumbnails, client-side parallel image compression, and optional Cloudinary or S3/R2 object storage

**Coming soon:** real payments, messages and ID checks.

---

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | **Next.js 16 + TypeScript**, Tailwind CSS 4, `date-fns`, `lucide-react`, `react-leaflet` | Required by the brief; Tailwind makes it quick to match Airbnb's spacing, radii and shadows |
| Backend | **Django 6 + Django REST Framework** | Mature ORM + migrations, admin panel for free, DRF serializers/viewsets keep the API small and consistent |
| Database | **SQLite** | Required by the brief; configured with WAL mode and `SQLITE_PATH` for persistent disk storage |
| Media | **Local Persistent Disk / Cloudinary / S3-compatible** | Stores uploads in `MEDIA_ROOT` (`/data/media` on Render) or auto-switches to Cloudinary / S3 / R2 when configured |
| Hosting | Render (two web services from `render.yaml`) | One Blueprint deploys `wanderstay-api` (Starter + `/data` disk) and `wanderstay-web` |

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
- `python manage.py test` (inside `backend/`) — 29 API tests (health check, search filters, near-me distances, overlap rules, CRUD permissions, reviews, wishlist, media/cloud uploads, seed safety)
- `python manage.py createsuperuser` then visit `http://localhost:8000/admin/` to browse all tables
- Copy `backend/.env.example` to `backend/.env` if you want to upload photos to **Cloudinary** or **S3 / Cloudflare R2** locally (otherwise uploads save to `backend/media/`)
- `npm run lint` / `npm run build` in `frontend/`

---

## Architecture

```mermaid
flowchart LR
  B["Browser"]
  subgraph Render
    WEB["wanderstay-web<br/>Next.js app"]
    API["wanderstay-api<br/>Django + DRF<br/>accounts · listings · bookings"]
    DB[("SQLite (WAL)<br/>/data/db.sqlite3")]
    MEDIA[["Persistent Media / Cloud<br/>/data/media · Cloudinary · S3"]]
  end
  B -- "pages + JS" --> WEB
  B -- "fetch JSON · X-User-Id header" --> API
  API --> DB
  API --> MEDIA
  B -. "map tiles" .-> OSM[(OpenStreetMap)]
```

**How it works, in short**
1. The **website** (Next.js) is what you see in the browser.
2. It asks the **API** (Django) for data.
3. The API reads and saves that data in the **database** (SQLite).

**The backend has three parts**

| App | What it does |
|---|---|
| `accounts` | Users and the mock login |
| `listings` | Places, photos, reviews, search and wishlist |
| `bookings` | Bookings, prices and date checks |

**No double booking:** two bookings clash if each one starts before the other ends. The server checks this again
just before saving. A new guest can check in on the day the last guest leaves.

**Price:** (price per night × nights) + cleaning fee + 14% service fee. The price is saved with the booking, so later
price changes do not affect it.

**Login:** this is a demo, so there are no passwords on the website. It is not secure and is not meant for real users.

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
| `GET /health/` | – | Health check (`SELECT 1` DB probe → `200` healthy / `503` disconnected) |

---

## Deployment

Both apps are defined in [`render.yaml`](render.yaml) for **Render**:

1. Push this repo to GitHub.
2. Render dashboard → **New → Blueprint** → choose the repo (or update your existing services). Render configures:
   - `wanderstay-api` (Python, **Starter** plan, root `backend/`, start `bash start.sh`, 1 GB Persistent Disk `wanderstay-data` mounted at `/data`, `healthCheckPath: /api/health/`): sets `SQLITE_PATH=/data/db.sqlite3` and `MEDIA_ROOT=/data/media`, runs migrations, collects static files, seeds demo data on first boot only, and starts gunicorn. Check `https://<api>.onrender.com/api/health/` (`{"status": "healthy", "database": "connected", "service": "wanderstay-api"}`).
   - `wanderstay-web` (Node, root `frontend/`, `npm ci && npm run build`, `npm start`).
3. When asked for `NEXT_PUBLIC_API_URL`, enter the API's public URL (e.g. `https://wanderstay-api.onrender.com`).
   If Render gave the API a different URL, update the variable on `wanderstay-web` and redeploy it.
4. CORS already allows any `https://*.onrender.com` and `https://*.vercel.app` origin, and `ALLOWED_HOSTS` includes
   `.onrender.com`, so no other settings are needed.

Persistence & cloud media notes:
- Render Persistent Disks require at least the **Starter** plan (not available on the Free tier) and restrict the service to a single instance.
- `python manage.py seed` automatically skips seeding when listings or users already exist, preserving bookings, listings, and uploaded photos across restarts and redeploys.
- To store uploaded photos in **Cloudinary** or **AWS S3 / Cloudflare R2** instead of `/data/media`, add the variables from [`backend/.env.example`](backend/.env.example) in your Render service's **Environment** settings.
- The same `start.sh` also works on Railway (volume at `/data`), and the frontend can be deployed to Vercel with root directory `frontend`.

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
  config/            settings, urls, views (health check), storage (Cloudinary), pagination, error format, tests
  accounts/          User model, mocked auth, me/become-host
  listings/          models, selectors (search), serializers, views, permissions, tests
    management/commands/seed.py, seed_data.py
  bookings/          Booking model, services (pricing/availability), views, tests
  start.sh           production start (migrate, collectstatic, seed, gunicorn)
frontend/
  src/app/           routes: /, rooms/[id], book/[id], trips, wishlists, host, host/listings/…, account
  src/components/    explore · search · listing · booking · host · map · layout · ui
  src/context/       AuthContext, ThemeContext, ToastContext
  src/lib/           api client, types, formatting, URL search state, wishlist hook
docs/HOW_IT_WORKS.md walkthrough of the main flows (for the evaluation interview)
render.yaml          Render blueprint (API with /data disk + web service)
```
