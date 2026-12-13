"""python manage.py seed [--reset]

Creates categories, amenities, demo users, ~125 listings (2-3 in every Indian state/UT) with photos, past stays
with reviews and upcoming bookings, so the app is usable immediately.
Safe to run on every deploy: it does nothing if listings already exist (unless --reset).
"""
import random
from datetime import date, timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import User
from bookings import services as booking_services
from bookings.models import Booking
from listings.models import Amenity, Category, Listing, ListingImage, Review

from .seed_data import AMENITIES, CATEGORIES, LISTINGS, PHOTOS, REVIEW_COMMENTS, USERS, unsplash
from .seed_data_india import INDIA_HOSTS, india_listings

INTERIOR_KINDS = ["living", "bedroom", "kitchen", "bedroom", "bathroom", "living"]


def describe(title, city, highlight, bedrooms, guests, property_label):
    return (
        f"Welcome to our {property_label.lower()} in {city}. The space has {highlight}.\n\n"
        f"The space\n"
        f"There {'is' if bedrooms == 1 else 'are'} {bedrooms} bedroom{'s' if bedrooms != 1 else ''} with comfortable "
        f"beds and fresh linen, a bright living area and room for up to {guests} guests. "
        f"Everything has been set up so you can arrive, unpack and relax.\n\n"
        f"Guest access\n"
        f"You'll have the whole place to yourself. Self check-in is available from 2 pm with a smart lock.\n\n"
        f"Other things to note\n"
        f"We're happy to recommend local restaurants, guides and day trips. Quiet hours are 10 pm to 7 am."
    )


class Command(BaseCommand):
    help = "Seed the database with demo data."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Delete existing data first.")

    @transaction.atomic
    def handle(self, *args, reset=False, **options):
        if reset:
            Booking.objects.all().delete()
            Listing.objects.all().delete()
            User.objects.filter(is_staff=False).delete()
            Category.objects.all().delete()
            Amenity.objects.all().delete()
        elif Listing.objects.exists() or User.objects.exists():
            self.stdout.write("Data already present, skipping seed (use --reset to reseed).")
            return

        rng = random.Random(42)  # deterministic: same data every time
        today = date.today()

        categories = {
            slug: Category.objects.create(name=name, slug=slug, icon=icon, position=i)
            for i, (slug, name, icon) in enumerate(CATEGORIES)
        }
        amenities = {
            name: Amenity.objects.create(name=name, icon=icon, group=group) for name, icon, group in AMENITIES
        }
        safety = [amenities[n] for n in ("Smoke alarm", "First aid kit", "Fire extinguisher")]

        users = {}
        for username, first, last, is_host, superhost, city, langs, bio, demo in USERS + INDIA_HOSTS:
            user = User.objects.create_user(
                username=username, password="demo1234", first_name=first, last_name=last,
                email=f"{username}@example.com", is_host=is_host, is_superhost=superhost,
                city=city, languages=langs, bio=bio, is_demo_account=demo,
                response_rate=rng.choice([95, 98, 100, 100]),
            )
            # Spread "joined" dates so host cards read "Hosting for N years".
            user.date_joined = user.date_joined - timedelta(days=rng.randint(200, 2500))
            user.save(update_fields=["date_joined"])
            users[username] = user

        guests_pool = [u for u in users.values() if not u.is_host]
        listings = []
        # Indian stays are appended after the originals, so demo-trip indices below stay stable.
        for row in LISTINGS + india_listings():
            (title, city, state, country, lat, lng, cat, ptype, rtype, guests, bedrooms, beds, baths,
             price, cleaning, host, kind, amenity_names, highlight) = row
            listing = Listing.objects.create(
                host=users[host], category=categories[cat], title=title,
                description=describe(title, city, highlight, bedrooms, guests, Listing.PropertyType(ptype).label),
                property_type=ptype, room_type=rtype, address=f"{city}, {state}", city=city, state=state,
                country=country, latitude=Decimal(str(lat)), longitude=Decimal(str(lng)),
                max_guests=guests, bedrooms=bedrooms, beds=beds, bathrooms=Decimal(baths),
                price_per_night=Decimal(price), cleaning_fee=Decimal(cleaning),
            )
            listing.amenities.set([amenities[n] for n in amenity_names] + safety)

            exterior = PHOTOS[kind]
            photos = [exterior[len(listings) % len(exterior)]]
            for interior_kind in INTERIOR_KINDS:
                pool = [p for p in PHOTOS[interior_kind] if p not in photos]
                photos.append(rng.choice(pool))
            photos.append(exterior[(len(listings) + 1) % len(exterior)])
            ListingImage.objects.bulk_create(
                [ListingImage(listing=listing, url=unsplash(pid), position=i) for i, pid in enumerate(dict.fromkeys(photos))]
            )
            listings.append(listing)

        # Past stays with reviews (spaced so they never overlap on a listing).
        for listing in listings:
            cursor = today - timedelta(days=rng.randint(20, 40))
            for _ in range(rng.randint(2, 7)):
                nights = rng.randint(2, 5)
                check_out = cursor
                check_in = check_out - timedelta(days=nights)
                guest = rng.choice(guests_pool)
                booking = self._booking(listing, guest, check_in, check_out, rng)
                Review.objects.create(
                    listing=listing, author=guest, booking=booking,
                    rating=rng.choices([5, 4, 3], weights=[70, 25, 5])[0],
                    cleanliness=rng.choice([4, 5, 5]), accuracy=rng.choice([4, 5, 5]),
                    communication=rng.choice([5, 5, 4]), location=rng.choice([4, 5, 5]),
                    value=rng.choice([4, 4, 5]), comment=rng.choice(REVIEW_COMMENTS),
                )
                cursor = check_in - timedelta(days=rng.randint(3, 25))

        # Upcoming bookings that block dates on calendars.
        for listing in listings[::2]:
            start = today + timedelta(days=rng.randint(5, 40))
            for _ in range(rng.randint(1, 2)):
                nights = rng.randint(2, 6)
                guest = rng.choice([g for g in guests_pool if g.username not in ("arjun",)])
                self._booking(listing, guest, start, start + timedelta(days=nights), rng)
                start += timedelta(days=nights + rng.randint(4, 15))

        # Give the main demo guest a realistic "My Trips" page.
        arjun = users["arjun"]
        self._booking(listings[5], arjun, today + timedelta(days=60), today + timedelta(days=64), rng)
        self._booking(listings[25], arjun, today + timedelta(days=95), today + timedelta(days=99), rng)
        # A finished stay with no review yet → shows "Write a review".
        self._booking(listings[17], arjun, today - timedelta(days=12), today - timedelta(days=9), rng)

        self.stdout.write(self.style.SUCCESS(
            f"Seeded {Listing.objects.count()} listings, {User.objects.count()} users, "
            f"{Booking.objects.count()} bookings, {Review.objects.count()} reviews."
        ))

    @staticmethod
    def _booking(listing, guest, check_in, check_out, rng):
        # Seed data bypasses create_booking()'s "no past dates" rule, but still uses the same pricing.
        if booking_services.overlapping_bookings(listing, check_in, check_out).exists():
            return None
        q = booking_services.quote(listing, check_in, check_out)
        return Booking.objects.create(
            listing=listing, guest=guest, check_in=check_in, check_out=check_out,
            guests=rng.randint(1, listing.max_guests), nightly_price=q.nightly_price, nights=q.nights,
            subtotal=q.subtotal, cleaning_fee=q.cleaning_fee, service_fee=q.service_fee, taxes=q.taxes,
            total_price=q.total_price, payment_reference=f"MOCK-SEED{rng.randint(10000, 99999)}",
        )
