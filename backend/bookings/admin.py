from django.contrib import admin

from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ["id", "listing", "guest", "check_in", "check_out", "guests", "total_price", "status"]
    list_filter = ["status"]
    search_fields = ["listing__title", "guest__username", "payment_reference"]
    date_hierarchy = "check_in"
