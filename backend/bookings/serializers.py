from rest_framework import serializers

from accounts.serializers import UserSummarySerializer
from listings.models import Listing

from .models import Booking


class BookingListingSerializer(serializers.ModelSerializer):
    """Just enough of the listing to render a trip card."""

    image = serializers.SerializerMethodField()
    host_name = serializers.CharField(source="host.display_name", read_only=True)

    class Meta:
        model = Listing
        fields = ["id", "title", "city", "state", "country", "image", "host_name", "property_type"]

    def get_image(self, obj):
        first = next(iter(obj.images.all()), None)
        return first.url if first else None


class BookingSerializer(serializers.ModelSerializer):
    listing = BookingListingSerializer(read_only=True)
    guest = UserSummarySerializer(read_only=True)
    can_review = serializers.SerializerMethodField()
    has_review = serializers.SerializerMethodField()
    timeline = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            "id", "listing", "guest", "check_in", "check_out", "guests",
            "nightly_price", "nights", "subtotal", "cleaning_fee", "service_fee", "taxes", "total_price",
            "status", "payment_reference", "created_at", "cancelled_at",
            "timeline", "can_review", "has_review",
        ]

    def _today(self):
        return self.context["today"]

    def get_timeline(self, obj):
        """upcoming | current | past | cancelled — drives the My Trips tabs."""
        if obj.status == Booking.Status.CANCELLED:
            return "cancelled"
        today = self._today()
        if obj.check_in > today:
            return "upcoming"
        if obj.check_out > today:
            return "current"
        return "past"

    def get_has_review(self, obj):
        return hasattr(obj, "review") and obj.review is not None

    def get_can_review(self, obj):
        return self.get_timeline(obj) == "past" and not self.get_has_review(obj)


class BookingCreateSerializer(serializers.Serializer):
    listing_id = serializers.PrimaryKeyRelatedField(queryset=Listing.objects.all(), source="listing")
    check_in = serializers.DateField()
    check_out = serializers.DateField()
    guests = serializers.IntegerField(min_value=1, max_value=16)
