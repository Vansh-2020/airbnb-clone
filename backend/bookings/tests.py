from datetime import date, timedelta
from decimal import Decimal

from rest_framework.test import APITestCase

from accounts.models import User
from listings.models import Listing, ListingImage

from .models import Booking


def make_listing(host, **kwargs):
    defaults = dict(
        title="Test villa by the sea", description="A lovely test listing with a view.", city="Goa",
        country="India", max_guests=4, price_per_night=Decimal("1000"), cleaning_fee=Decimal("200"),
    )
    listing = Listing.objects.create(host=host, **(defaults | kwargs))
    ListingImage.objects.create(listing=listing, url="https://example.com/a.jpg")
    return listing


class BookingFlowTests(APITestCase):
    def setUp(self):
        self.host = User.objects.create_user("host", is_host=True)
        self.guest = User.objects.create_user("guest")
        self.listing = make_listing(self.host)
        self.today = date.today()

    def book(self, user, start, nights, guests=2):
        self.client.credentials(HTTP_X_USER_ID=str(user.id))
        return self.client.post("/api/bookings/", {
            "listing_id": self.listing.id,
            "check_in": (self.today + timedelta(days=start)).isoformat(),
            "check_out": (self.today + timedelta(days=start + nights)).isoformat(),
            "guests": guests,
        }, format="json")

    def test_booking_requires_login(self):
        res = self.client.post("/api/bookings/", {}, format="json")
        self.assertEqual(res.status_code, 401)

    def test_booking_snapshots_price_breakdown(self):
        res = self.book(self.guest, 10, 3)
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["nights"], 3)
        self.assertEqual(Decimal(res.data["subtotal"]), Decimal("3000"))
        self.assertEqual(Decimal(res.data["service_fee"]), Decimal("420"))  # 14% of 3000
        self.assertEqual(Decimal(res.data["total_price"]), Decimal("3620"))
        self.assertEqual(res.data["timeline"], "upcoming")

    def test_overlapping_dates_are_rejected(self):
        self.assertEqual(self.book(self.guest, 10, 3).status_code, 201)
        other = User.objects.create_user("other")
        res = self.book(other, 11, 2)
        self.assertEqual(res.status_code, 400)
        self.assertIn("no longer available", res.data["detail"])

    def test_back_to_back_stays_are_allowed(self):
        self.assertEqual(self.book(self.guest, 10, 3).status_code, 201)
        other = User.objects.create_user("other")
        self.assertEqual(self.book(other, 13, 2).status_code, 201)  # check-in on previous check-out day

    def test_cancelled_booking_frees_dates(self):
        booking_id = self.book(self.guest, 10, 3).data["id"]
        self.assertEqual(self.client.post(f"/api/bookings/{booking_id}/cancel/").status_code, 200)
        other = User.objects.create_user("other")
        self.assertEqual(self.book(other, 10, 3).status_code, 201)

    def test_validation_rules(self):
        self.assertEqual(self.book(self.guest, -2, 1).status_code, 400)  # past
        self.assertEqual(self.book(self.guest, 5, 2, guests=9).status_code, 400)  # too many guests
        self.assertEqual(self.book(self.host, 5, 2).status_code, 400)  # own listing
        self.client.credentials(HTTP_X_USER_ID=str(self.guest.id))
        res = self.client.post("/api/bookings/", {
            "listing_id": self.listing.id, "check_in": "2030-01-05", "check_out": "2030-01-05", "guests": 1,
        }, format="json")
        self.assertEqual(res.status_code, 400)

    def test_availability_lists_booked_ranges(self):
        self.book(self.guest, 10, 3)
        res = self.client.get(f"/api/listings/{self.listing.id}/availability/")
        self.assertEqual(len(res.data["booked"]), 1)

    def test_quote_endpoint(self):
        start = (self.today + timedelta(days=3)).isoformat()
        end = (self.today + timedelta(days=5)).isoformat()
        res = self.client.get(f"/api/listings/{self.listing.id}/quote/?check_in={start}&check_out={end}&guests=2")
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data["available"])
        self.assertEqual(res.data["total_price"], 2480.0)

    def test_my_trips_only_shows_own_bookings(self):
        self.book(self.guest, 10, 3)
        other = User.objects.create_user("other")
        self.client.credentials(HTTP_X_USER_ID=str(other.id))
        self.assertEqual(self.client.get("/api/bookings/").data, [])

    def test_host_sees_reservations_on_their_listings(self):
        self.book(self.guest, 10, 3)
        self.client.credentials(HTTP_X_USER_ID=str(self.host.id))
        res = self.client.get("/api/host/reservations/")
        self.assertEqual(len(res.data), 1)
        self.assertEqual(res.data[0]["guest"]["id"], self.guest.id)

    def test_review_only_after_completed_stay(self):
        upcoming = self.book(self.guest, 10, 3).data["id"]
        res = self.client.post(f"/api/listings/{self.listing.id}/reviews/",
                               {"booking_id": upcoming, "rating": 5, "comment": "Wonderful stay overall!"}, format="json")
        self.assertEqual(res.status_code, 400)

        past = Booking.objects.create(
            listing=self.listing, guest=self.guest, check_in=self.today - timedelta(days=5),
            check_out=self.today - timedelta(days=2), guests=1, nightly_price=1000, nights=3,
            subtotal=3000, total_price=3000,
        )
        res = self.client.post(f"/api/listings/{self.listing.id}/reviews/",
                               {"booking_id": past.id, "rating": 5, "comment": "Wonderful stay overall!"}, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        res = self.client.post(f"/api/listings/{self.listing.id}/reviews/",
                               {"booking_id": past.id, "rating": 4, "comment": "Trying to review twice."}, format="json")
        self.assertEqual(res.status_code, 400)
