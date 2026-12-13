import tempfile
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path
from unittest.mock import patch

from django.core.files.storage import FileSystemStorage
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import override_settings
from rest_framework.test import APITestCase

from config.storage import CloudinaryMediaStorage

from accounts.models import User
from bookings.models import Booking
from bookings.tests import make_listing

from .models import Amenity, Category, Listing


class ListingSearchTests(APITestCase):
    def setUp(self):
        self.host = User.objects.create_user("host", is_host=True, is_superhost=True)
        self.beach = Category.objects.create(name="Beachfront", slug="beachfront", icon="waves")
        self.pool = Amenity.objects.create(name="Pool", icon="pool")
        self.goa = make_listing(self.host, title="Goa beach villa", city="Goa", category=self.beach,
                                price_per_night=Decimal("8000"), property_type="villa")
        self.goa.amenities.add(self.pool)
        self.delhi = make_listing(self.host, title="Delhi city flat", city="Delhi", max_guests=2,
                                  price_per_night=Decimal("3000"), property_type="apartment")

    def ids(self, query=""):
        res = self.client.get(f"/api/listings/{query}")
        self.assertEqual(res.status_code, 200)
        return {item["id"] for item in res.data["results"]}

    def test_paginated_shape(self):
        res = self.client.get("/api/listings/?page_size=1")
        self.assertEqual(res.data["count"], 2)
        self.assertTrue(res.data["has_more"])
        self.assertEqual(len(res.data["results"]), 1)

    def test_filters(self):
        self.assertEqual(self.ids("?location=goa"), {self.goa.id})
        self.assertEqual(self.ids("?guests=3"), {self.goa.id})
        self.assertEqual(self.ids("?category=beachfront"), {self.goa.id})
        self.assertEqual(self.ids("?max_price=5000"), {self.delhi.id})
        self.assertEqual(self.ids("?property_type=apartment,cabin"), {self.delhi.id})
        self.assertEqual(self.ids(f"?amenities={self.pool.id}"), {self.goa.id})
        self.assertEqual(self.ids("?superhost=true"), {self.goa.id, self.delhi.id})

    def test_date_filter_hides_booked_listings(self):
        guest = User.objects.create_user("guest")
        start = date.today() + timedelta(days=10)
        Booking.objects.create(listing=self.goa, guest=guest, check_in=start, check_out=start + timedelta(days=3),
                               guests=1, nightly_price=1, nights=3, subtotal=3, total_price=3)
        q = f"?check_in={start + timedelta(days=1)}&check_out={start + timedelta(days=5)}"
        self.assertEqual(self.ids(q), {self.delhi.id})

    def test_near_me_orders_by_distance(self):
        self.goa.latitude, self.goa.longitude = Decimal("15.4909"), Decimal("73.8278")
        self.goa.save()
        self.delhi.latitude, self.delhi.longitude = Decimal("28.6139"), Decimal("77.2090")
        self.delhi.save()
        # Searching from Mumbai: Goa (~420 km) should come before Delhi (~1150 km).
        res = self.client.get("/api/listings/?near_lat=19.0760&near_lng=72.8777")
        results = res.data["results"]
        self.assertEqual([r["id"] for r in results], [self.goa.id, self.delhi.id])
        self.assertTrue(400 < results[0]["distance_km"] < 460, results[0]["distance_km"])
        self.assertTrue(1100 < results[1]["distance_km"] < 1200, results[1]["distance_km"])
        # radius_km keeps only listings within that distance
        res = self.client.get("/api/listings/?near_lat=19.0760&near_lng=72.8777&radius_km=600")
        self.assertEqual([r["id"] for r in res.data["results"]], [self.goa.id])
        # normal searches don't carry a distance
        self.assertIsNone(self.client.get("/api/listings/").data["results"][0]["distance_km"])

    def test_price_stats(self):
        res = self.client.get("/api/listings/price-stats/")
        self.assertEqual((res.data["min"], res.data["max"]), (3000, 8000))
        self.assertEqual(sum(res.data["histogram"]), 2)


class HostCrudTests(APITestCase):
    def setUp(self):
        self.host = User.objects.create_user("host", is_host=True)
        self.guest = User.objects.create_user("guest")
        self.wifi = Amenity.objects.create(name="Wifi", icon="wifi")
        self.payload = {
            "title": "Brand new cabin", "description": "A cosy cabin in the woods with a fireplace.",
            "property_type": "cabin", "room_type": "entire", "city": "Manali", "country": "India",
            "max_guests": 3, "bedrooms": 1, "beds": 2, "bathrooms": "1.0", "price_per_night": "4500",
            "cleaning_fee": "500", "amenity_ids": [self.wifi.id],
            "image_urls": ["https://example.com/1.jpg", "https://example.com/2.jpg"],
        }

    def as_user(self, user):
        self.client.credentials(HTTP_X_USER_ID=str(user.id))

    def test_guest_cannot_create_listing(self):
        self.as_user(self.guest)
        self.assertEqual(self.client.post("/api/listings/", self.payload, format="json").status_code, 403)

    def test_full_crud_cycle(self):
        self.as_user(self.host)
        res = self.client.post("/api/listings/", self.payload, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        listing_id = res.data["id"]
        self.assertEqual(len(res.data["images"]), 2)
        self.assertEqual(res.data["amenities"][0]["name"], "Wifi")

        res = self.client.patch(f"/api/listings/{listing_id}/",
                                {"price_per_night": "5000", "image_urls": ["https://example.com/3.jpg"]}, format="json")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(Decimal(res.data["price_per_night"]), Decimal("5000"))
        self.assertEqual([i["url"] for i in res.data["images"]], ["https://example.com/3.jpg"])

        mine = self.client.get("/api/host/listings/").data
        self.assertEqual([m["id"] for m in mine], [listing_id])

        self.assertEqual(self.client.delete(f"/api/listings/{listing_id}/").status_code, 204)
        self.assertFalse(Listing.objects.filter(pk=listing_id).exists())

    def test_create_requires_photo(self):
        self.as_user(self.host)
        res = self.client.post("/api/listings/", self.payload | {"image_urls": []}, format="json")
        self.assertEqual(res.status_code, 400)

    def test_only_owner_can_edit_or_delete(self):
        listing = make_listing(self.host)
        other_host = User.objects.create_user("other", is_host=True)
        self.as_user(other_host)
        self.assertEqual(self.client.patch(f"/api/listings/{listing.id}/", {"title": "Hacked title"}, format="json").status_code, 403)
        self.assertEqual(self.client.delete(f"/api/listings/{listing.id}/").status_code, 403)

    def test_cannot_delete_with_upcoming_reservations(self):
        listing = make_listing(self.host)
        start = date.today() + timedelta(days=3)
        Booking.objects.create(listing=listing, guest=self.guest, check_in=start, check_out=start + timedelta(days=2),
                               guests=1, nightly_price=1, nights=2, subtotal=2, total_price=2)
        self.as_user(self.host)
        self.assertEqual(self.client.delete(f"/api/listings/{listing.id}/").status_code, 400)

    def test_become_host(self):
        self.as_user(self.guest)
        res = self.client.post("/api/auth/me/become-host/")
        self.assertTrue(res.data["is_host"])


class WishlistTests(APITestCase):
    def test_add_list_remove(self):
        host = User.objects.create_user("host", is_host=True)
        guest = User.objects.create_user("guest")
        listing = make_listing(host)
        self.client.credentials(HTTP_X_USER_ID=str(guest.id))
        self.assertEqual(self.client.post("/api/wishlist/", {"listing_id": listing.id}, format="json").status_code, 201)
        self.assertEqual(self.client.post("/api/wishlist/", {"listing_id": listing.id}, format="json").status_code, 200)
        items = self.client.get("/api/wishlist/").data
        self.assertEqual([i["id"] for i in items], [listing.id])
        self.assertTrue(self.client.get(f"/api/listings/{listing.id}/").data["is_wishlisted"])
        self.assertEqual(self.client.delete(f"/api/wishlist/{listing.id}/").status_code, 204)
        self.assertEqual(self.client.get("/api/wishlist/").data, [])


class ImageUploadTests(APITestCase):
    def setUp(self):
        self.host = User.objects.create_user("uploadhost", is_host=True)
        self.client.credentials(HTTP_X_USER_ID=str(self.host.id))
        self.image = SimpleUploadedFile("photo.jpg", b"\xff\xd8\xff\xe0test-jpeg", content_type="image/jpeg")

    def test_cloudinary_storage_upload_and_url(self):
        storage = CloudinaryMediaStorage(folder="wanderstay")
        with (
            patch("config.storage.cloudinary.config"),
            patch(
                "config.storage.cloudinary.uploader.upload",
                return_value={
                    "public_id": "wanderstay/listings/abc123",
                    "format": "jpg",
                    "secure_url": "https://res.cloudinary.com/demo/image/upload/v1/wanderstay/listings/abc123.jpg",
                },
            ) as mock_upload,
            patch("listings.views.default_storage", storage),
        ):
            res = self.client.post("/api/uploads/", {"file": self.image}, format="multipart")
            self.assertEqual(res.status_code, 201)
            self.assertEqual(
                res.data["url"],
                "https://res.cloudinary.com/demo/image/upload/v1/wanderstay/listings/abc123.jpg",
            )
            mock_upload.assert_called_once()

    def test_upload_error_returns_validation_error(self):
        with patch("listings.views.default_storage.save", side_effect=RuntimeError("bad credentials")):
            res = self.client.post("/api/uploads/", {"file": self.image}, format="multipart")
            self.assertEqual(res.status_code, 400)
            self.assertIn("Cloud upload failed", res.data["detail"])

    def test_media_root_upload_and_serve_persistence(self):
        with tempfile.TemporaryDirectory() as media_dir:
            storage = FileSystemStorage(location=media_dir, base_url="/media/")
            with override_settings(MEDIA_ROOT=Path(media_dir)), patch("listings.views.default_storage", storage):
                res = self.client.post("/api/uploads/", {"file": self.image}, format="multipart")
                self.assertEqual(res.status_code, 201)
                self.assertIn("/media/listings/", res.data["url"])
                rel_path = res.data["url"].split("/media/", 1)[1]
                self.assertTrue((Path(media_dir) / rel_path).is_file())
                served = self.client.get(f"/media/{rel_path}")
                self.assertEqual(served.status_code, 200)

    def test_seed_skips_existing_data(self):
        listing = make_listing(self.host, title="Custom persistent stay")
        call_command("seed")
        self.assertTrue(Listing.objects.filter(id=listing.id, title="Custom persistent stay").exists())
        self.assertEqual(Listing.objects.count(), 1)
