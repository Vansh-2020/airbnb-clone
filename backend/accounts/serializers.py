from rest_framework import serializers

from .models import User


class UserSummarySerializer(serializers.ModelSerializer):
    """Small public view of a user, embedded in listings, reviews and bookings."""

    name = serializers.CharField(source="display_name", read_only=True)

    class Meta:
        model = User
        fields = ["id", "name", "avatar_url", "is_host", "is_superhost"]


class HostProfileSerializer(serializers.ModelSerializer):
    """Host card shown on the listing detail page."""

    name = serializers.CharField(source="display_name", read_only=True)
    joined = serializers.DateTimeField(source="date_joined", read_only=True)
    listing_count = serializers.IntegerField(read_only=True, default=0)
    review_count = serializers.IntegerField(read_only=True, default=0)
    rating = serializers.FloatField(read_only=True, default=None)

    class Meta:
        model = User
        fields = [
            "id", "name", "avatar_url", "is_superhost", "bio", "city", "languages",
            "response_rate", "joined", "listing_count", "review_count", "rating",
        ]


class MeSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="display_name", read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "username", "name", "first_name", "last_name", "email", "avatar_url",
            "is_host", "is_superhost", "bio", "city", "languages",
        ]
        read_only_fields = ["id", "username", "is_host", "is_superhost"]
