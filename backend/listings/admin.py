from django.contrib import admin

from .models import Amenity, Category, Listing, ListingImage, Review, WishlistItem


class ListingImageInline(admin.TabularInline):
    model = ListingImage
    extra = 0


@admin.register(Listing)
class ListingAdmin(admin.ModelAdmin):
    list_display = ["title", "city", "country", "host", "property_type", "price_per_night", "is_active"]
    list_filter = ["property_type", "room_type", "category", "is_active", "country"]
    search_fields = ["title", "city", "country", "host__username"]
    filter_horizontal = ["amenities"]
    inlines = [ListingImageInline]


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ["listing", "author", "rating", "created_at"]
    list_filter = ["rating"]


admin.site.register(Category)
admin.site.register(Amenity)
admin.site.register(WishlistItem)
