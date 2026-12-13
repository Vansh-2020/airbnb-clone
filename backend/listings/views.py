import uuid
from datetime import date
from pathlib import Path

from django.conf import settings
from django.core.files.storage import default_storage
from django.db.models import Avg, Count, Max, Min, Q, Sum
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import cache_control
from rest_framework import generics, mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework.views import APIView

from bookings import services as booking_services
from bookings.models import Booking

from .models import Amenity, Category, Listing, Review, WishlistItem
from .permissions import IsHost, IsListingOwnerOrReadOnly
from .selectors import _parse_date, listings_with_stats, search_listings
from .serializers import (
    AmenitySerializer,
    CategorySerializer,
    ListingCardSerializer,
    ListingDetailSerializer,
    ListingWriteSerializer,
    ReviewSerializer,
)


@method_decorator(cache_control(public=True, max_age=300), name="dispatch")
class CategoryListView(generics.ListAPIView):
    """GET /api/categories/"""

    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    pagination_class = None


@method_decorator(cache_control(public=True, max_age=300), name="dispatch")
class AmenityListView(generics.ListAPIView):
    """GET /api/amenities/"""

    queryset = Amenity.objects.all()
    serializer_class = AmenitySerializer
    pagination_class = None


class ListingViewSet(viewsets.ModelViewSet):
    """
    GET    /api/listings/                 search + filters + pagination (explore grid)
    POST   /api/listings/                 create (hosts only)
    GET    /api/listings/{id}/            detail
    PATCH  /api/listings/{id}/            update (owner only)
    DELETE /api/listings/{id}/            delete (owner only)
    GET    /api/listings/{id}/availability/
    GET    /api/listings/{id}/quote/?check_in=&check_out=&guests=
    GET    /api/listings/{id}/reviews/    POST to leave a review after a stay
    GET    /api/listings/price-stats/     price histogram for the filter modal
    """

    permission_classes = [IsAuthenticatedOrReadOnly, IsListingOwnerOrReadOnly]

    def get_queryset(self):
        if self.action == "list":
            return search_listings(self.request.query_params, self.request.user)
        qs = listings_with_stats(self.request.user)
        # Hosts can still open their own paused listings; everyone else only sees active ones.
        user_id = getattr(self.request.user, "id", None)
        return qs.filter(Q(is_active=True) | Q(host_id=user_id))

    def get_serializer_class(self):
        if self.action == "list":
            return ListingCardSerializer
        if self.action in ("create", "update", "partial_update"):
            return ListingWriteSerializer
        return ListingDetailSerializer

    def get_permissions(self):
        if self.action == "create":
            return [IsAuthenticated(), IsHost()]
        return super().get_permissions()

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        if not getattr(request.user, "is_authenticated", False):
            response["Cache-Control"] = "public, max-age=60"
            response["Vary"] = "X-User-Id"
        return response

    def retrieve(self, request, *args, **kwargs):
        listing = self.get_object()
        reviews = Review.objects.filter(listing=listing).aggregate(
            cleanliness=Avg("cleanliness"), accuracy=Avg("accuracy"), communication=Avg("communication"),
            location=Avg("location"), value=Avg("value"),
        )
        host_reviews = Review.objects.filter(listing__host=listing.host).aggregate(n=Count("id"), avg=Avg("rating"))
        context = self.get_serializer_context() | {
            "rating_breakdown": {k: round(v, 1) for k, v in reviews.items() if v is not None} or None,
            "host_stats": {
                "listing_count": listing.host.listings.filter(is_active=True).count(),
                "review_count": host_reviews["n"],
                "rating": round(host_reviews["avg"], 2) if host_reviews["avg"] else None,
            },
        }
        return Response(ListingDetailSerializer(listing, context=context).data)

    def perform_create(self, serializer):
        serializer.save(host=self.request.user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        listing = listings_with_stats(request.user).get(pk=serializer.instance.pk)
        return Response(ListingDetailSerializer(listing, context=self.get_serializer_context()).data, status=201)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        listing = listings_with_stats(request.user).get(pk=instance.pk)
        return Response(ListingDetailSerializer(listing, context=self.get_serializer_context()).data)

    def perform_destroy(self, instance):
        upcoming = instance.bookings.filter(status=Booking.Status.CONFIRMED, check_out__gt=date.today()).count()
        if upcoming:
            raise ValidationError(
                {"non_field_errors": [f"This listing has {upcoming} upcoming reservation(s). Cancel them before deleting."]}
            )
        instance.delete()

    # --- extra endpoints ---------------------------------------------------

    @action(detail=True, methods=["get"])
    def availability(self, request, pk=None):
        listing = self.get_object()
        return Response({"listing_id": listing.id, "booked": booking_services.booked_ranges(listing)})

    @action(detail=True, methods=["get"])
    def quote(self, request, pk=None):
        listing = self.get_object()
        check_in = _parse_date(request.query_params.get("check_in"))
        check_out = _parse_date(request.query_params.get("check_out"))
        if not check_in or not check_out:
            raise ValidationError({"non_field_errors": ["check_in and check_out are required (YYYY-MM-DD)."]})
        guests = int(request.query_params.get("guests") or 1)
        booking_services.validate_stay(listing, check_in, check_out, guests)
        available = not booking_services.overlapping_bookings(listing, check_in, check_out).exists()
        return Response({"available": available, **booking_services.quote(listing, check_in, check_out).as_dict()})

    @action(detail=True, methods=["get", "post"], permission_classes=[IsAuthenticatedOrReadOnly])
    def reviews(self, request, pk=None):
        listing = self.get_object()
        if request.method == "GET":
            qs = Review.objects.filter(listing=listing).select_related("author", "booking")
            page = self.paginate_queryset(qs)
            return self.get_paginated_response(ReviewSerializer(page, many=True).data)

        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking = Booking.objects.filter(
            pk=serializer.validated_data.pop("booking_id"), listing=listing, guest=request.user
        ).first()
        if booking is None:
            raise ValidationError({"booking_id": ["You can only review places you've stayed at."]})
        if booking.status != Booking.Status.CONFIRMED or booking.check_out > date.today():
            raise ValidationError({"booking_id": ["You can leave a review after your stay ends."]})
        if Review.objects.filter(booking=booking).exists():
            raise ValidationError({"booking_id": ["You've already reviewed this stay."]})
        review = serializer.save(listing=listing, author=request.user, booking=booking)
        return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["get"], url_path="price-stats")
    def price_stats(self, request):
        """Min/max price and a 24-bucket histogram for the filters modal."""
        params = request.query_params.copy()
        params.pop("min_price", None)
        params.pop("max_price", None)
        qs = search_listings(params, None)
        bounds = qs.aggregate(lo=Min("price_per_night"), hi=Max("price_per_night"))
        lo, hi = int(bounds["lo"] or 0), int(bounds["hi"] or 0)
        buckets = [0] * 24
        if hi > lo:
            width = (hi - lo) / len(buckets)
            for price in qs.values_list("price_per_night", flat=True):
                idx = min(int((float(price) - lo) / width), len(buckets) - 1)
                buckets[idx] += 1
        elif hi:
            buckets[0] = qs.count()
        return Response({"min": lo, "max": hi, "histogram": buckets})


class HostListingsView(generics.ListAPIView):
    """GET /api/host/listings/ — the current host's listings with booking stats."""

    serializer_class = ListingCardSerializer
    permission_classes = [IsAuthenticated, IsHost]
    pagination_class = None

    def get_queryset(self):
        return listings_with_stats(self.request.user).filter(host=self.request.user).order_by("-created_at")

    def list(self, request, *args, **kwargs):
        listings = list(self.get_queryset())
        today = date.today()
        stats = {
            row["listing_id"]: row
            for row in Booking.objects.filter(listing__host=request.user, status=Booking.Status.CONFIRMED)
            .values("listing_id")
            .annotate(
                upcoming=Count("id", filter=Q(check_out__gt=today)),
                total_bookings=Count("id"),
                earnings=Sum("subtotal"),
            )
        }
        data = ListingCardSerializer(listings, many=True, context=self.get_serializer_context()).data
        for item, listing in zip(data, listings):
            s = stats.get(listing.id, {})
            item["is_active"] = listing.is_active
            item["upcoming_bookings"] = s.get("upcoming", 0)
            item["total_bookings"] = s.get("total_bookings", 0)
            item["earnings"] = float(s.get("earnings") or 0)
        return Response(data)


class WishlistView(APIView):
    """GET /api/wishlist/  ·  POST /api/wishlist/ {listing_id}"""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        ids = list(WishlistItem.objects.filter(user=request.user).values_list("listing_id", flat=True))
        by_id = {listing.id: listing for listing in listings_with_stats(request.user).filter(pk__in=ids, is_active=True)}
        ordered = [by_id[i] for i in ids if i in by_id]  # newest saved first
        return Response(ListingCardSerializer(ordered, many=True).data)

    def post(self, request):
        listing = get_object_or_404(Listing, pk=request.data.get("listing_id"), is_active=True)
        _, created = WishlistItem.objects.get_or_create(user=request.user, listing=listing)
        return Response({"listing_id": listing.id, "is_wishlisted": True}, status=201 if created else 200)


class WishlistItemView(APIView):
    """DELETE /api/wishlist/{listing_id}/"""

    permission_classes = [IsAuthenticated]

    def delete(self, request, listing_id):
        WishlistItem.objects.filter(user=request.user, listing_id=listing_id).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ImageUploadView(APIView):
    """POST /api/uploads/ (multipart, field `file`) → {"url": "..."}.

    Stores the file under MEDIA_ROOT and returns an absolute URL that can be saved
    in a listing's image_urls. Swap `default_storage` for S3/Cloudinary in production.
    """

    permission_classes = [IsAuthenticated, IsHost]
    parser_classes = [MultiPartParser, FormParser]
    ALLOWED = {".jpg", ".jpeg", ".png", ".webp", ".gif"}

    def post(self, request):
        file = request.FILES.get("file")
        if not file:
            raise ValidationError({"file": ["Choose an image to upload."]})
        ext = Path(file.name).suffix.lower()
        if ext not in self.ALLOWED or not (file.content_type or "").startswith("image/"):
            raise ValidationError({"file": ["Upload a JPG, PNG, WEBP or GIF image."]})
        if file.size > settings.MAX_UPLOAD_MB * 1024 * 1024:
            raise ValidationError({"file": [f"Images must be under {settings.MAX_UPLOAD_MB} MB."]})
        try:
            name = default_storage.save(f"listings/{uuid.uuid4().hex}{ext}", file)
            url = default_storage.url(name)
        except Exception as exc:
            raise ValidationError({"file": [f"Cloud upload failed: {exc}"]}) from exc
        return Response({"url": request.build_absolute_uri(url)}, status=201)
