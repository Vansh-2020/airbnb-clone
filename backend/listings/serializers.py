from django.db import transaction
from rest_framework import serializers

from accounts.serializers import HostProfileSerializer, UserSummarySerializer

from .models import Amenity, Category, Listing, ListingImage, Review

MAX_PHOTOS = 20


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug", "icon"]


class AmenitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Amenity
        fields = ["id", "name", "icon", "group"]


class ListingImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ListingImage
        fields = ["id", "url", "caption", "position"]


class _StatsMixin(serializers.Serializer):
    """Fields that come from listings_with_stats() annotations."""

    avg_rating = serializers.SerializerMethodField()
    review_count = serializers.IntegerField(read_only=True, default=0)
    is_wishlisted = serializers.BooleanField(read_only=True, default=False)
    is_guest_favourite = serializers.SerializerMethodField()

    def get_avg_rating(self, obj):
        value = getattr(obj, "avg_rating", None)
        return round(value, 2) if value is not None else None

    def get_is_guest_favourite(self, obj):
        rating = getattr(obj, "avg_rating", None) or 0
        return rating >= 4.8 and getattr(obj, "review_count", 0) >= 3


class ListingCardSerializer(_StatsMixin, serializers.ModelSerializer):
    """Compact shape for the explore grid, wishlist and map pins."""

    images = serializers.SerializerMethodField()
    host_is_superhost = serializers.BooleanField(source="host.is_superhost", read_only=True)
    property_type_label = serializers.CharField(source="get_property_type_display", read_only=True)
    category = serializers.SlugRelatedField(slug_field="slug", read_only=True)
    distance_km = serializers.SerializerMethodField()

    class Meta:
        model = Listing
        fields = [
            "id", "title", "city", "state", "country", "latitude", "longitude", "distance_km",
            "property_type", "property_type_label", "room_type", "category",
            "price_per_night", "max_guests", "bedrooms", "beds",
            "images", "host_is_superhost",
            "avg_rating", "review_count", "is_wishlisted", "is_guest_favourite", "created_at",
        ]

    def get_distance_km(self, obj):
        """Only present when the search was "near me" (see selectors.with_distance)."""
        value = getattr(obj, "distance_km", None)
        return round(value, 1) if value is not None else None

    def get_images(self, obj):
        # Uses the prefetched, ordered images; cards only need the first few.
        return [img.url for img in list(obj.images.all())[:5]]


class ListingDetailSerializer(_StatsMixin, serializers.ModelSerializer):
    host = serializers.SerializerMethodField()
    images = ListingImageSerializer(many=True, read_only=True)
    amenities = AmenitySerializer(many=True, read_only=True)
    category = CategorySerializer(read_only=True)
    property_type_label = serializers.CharField(source="get_property_type_display", read_only=True)
    room_type_label = serializers.CharField(source="get_room_type_display", read_only=True)
    rating_breakdown = serializers.SerializerMethodField()

    class Meta:
        model = Listing
        fields = [
            "id", "title", "description", "property_type", "property_type_label", "room_type", "room_type_label",
            "category", "address", "city", "state", "country", "latitude", "longitude",
            "max_guests", "bedrooms", "beds", "bathrooms", "price_per_night", "cleaning_fee",
            "images", "amenities", "host", "is_active", "created_at", "updated_at",
            "avg_rating", "review_count", "is_wishlisted", "is_guest_favourite", "rating_breakdown",
        ]

    def get_host(self, obj):
        return HostProfileSerializer(obj.host, context=self.context).data | self.context.get("host_stats", {})

    def get_rating_breakdown(self, obj):
        return self.context.get("rating_breakdown")


class ListingWriteSerializer(serializers.ModelSerializer):
    """Create/update a listing. Photos are sent as an ordered list of URLs."""

    amenity_ids = serializers.PrimaryKeyRelatedField(
        queryset=Amenity.objects.all(), many=True, required=False, source="amenities"
    )
    category_slug = serializers.SlugRelatedField(
        queryset=Category.objects.all(), slug_field="slug", source="category", required=False, allow_null=True
    )
    image_urls = serializers.ListField(
        child=serializers.URLField(max_length=500), write_only=True, required=False, allow_empty=False
    )

    class Meta:
        model = Listing
        fields = [
            "id", "title", "description", "property_type", "room_type", "category_slug",
            "address", "city", "state", "country", "latitude", "longitude",
            "max_guests", "bedrooms", "beds", "bathrooms", "price_per_night", "cleaning_fee",
            "amenity_ids", "image_urls", "is_active",
        ]
        extra_kwargs = {
            "title": {"min_length": 5},
            "description": {"min_length": 20},
        }

    def validate_image_urls(self, urls):
        if len(urls) > MAX_PHOTOS:
            raise serializers.ValidationError(f"Add at most {MAX_PHOTOS} photos.")
        return urls

    def validate(self, attrs):
        if self.instance is None and not attrs.get("image_urls"):
            raise serializers.ValidationError({"image_urls": ["Add at least one photo."]})
        lat, lng = attrs.get("latitude"), attrs.get("longitude")
        if lat is not None and not -90 <= lat <= 90:
            raise serializers.ValidationError({"latitude": ["Latitude must be between -90 and 90."]})
        if lng is not None and not -180 <= lng <= 180:
            raise serializers.ValidationError({"longitude": ["Longitude must be between -180 and 180."]})
        bedrooms = attrs.get("bedrooms", getattr(self.instance, "bedrooms", 1))
        beds = attrs.get("beds", getattr(self.instance, "beds", 1))
        if beds < 1 or bedrooms < 0:
            raise serializers.ValidationError({"beds": ["A listing needs at least one bed."]})
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        amenities = validated_data.pop("amenities", [])
        image_urls = validated_data.pop("image_urls", [])
        listing = Listing.objects.create(**validated_data)
        listing.amenities.set(amenities)
        self._replace_images(listing, image_urls)
        return listing

    @transaction.atomic
    def update(self, instance, validated_data):
        amenities = validated_data.pop("amenities", None)
        image_urls = validated_data.pop("image_urls", None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        instance.save()
        if amenities is not None:
            instance.amenities.set(amenities)
        if image_urls is not None:
            self._replace_images(instance, image_urls)
        return instance

    @staticmethod
    def _replace_images(listing, urls):
        listing.images.all().delete()
        ListingImage.objects.bulk_create(
            [ListingImage(listing=listing, url=url, position=i) for i, url in enumerate(urls)]
        )


class ReviewSerializer(serializers.ModelSerializer):
    author = UserSummarySerializer(read_only=True)
    booking_id = serializers.IntegerField(write_only=True)
    stay_month = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = [
            "id", "author", "booking_id", "rating", "cleanliness", "accuracy", "communication",
            "location", "value", "comment", "created_at", "stay_month",
        ]
        read_only_fields = ["id", "author", "created_at"]
        extra_kwargs = {"comment": {"min_length": 10, "max_length": 2000}}

    def get_stay_month(self, obj):
        if obj.booking_id and obj.booking:
            return obj.booking.check_in.strftime("%B %Y")
        return obj.created_at.strftime("%B %Y")
