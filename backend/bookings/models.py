from django.conf import settings
from django.db import models


class Booking(models.Model):
    """A reservation of a listing for [check_in, check_out).

    Prices are copied onto the booking when it is made, so later price edits by the
    host never change what a guest already agreed to pay.
    """

    class Status(models.TextChoices):
        CONFIRMED = "confirmed", "Confirmed"
        CANCELLED = "cancelled", "Cancelled"

    listing = models.ForeignKey("listings.Listing", on_delete=models.CASCADE, related_name="bookings")
    guest = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="bookings")

    check_in = models.DateField()
    check_out = models.DateField()
    guests = models.PositiveSmallIntegerField(default=1)

    # Price snapshot
    nightly_price = models.DecimalField(max_digits=10, decimal_places=2)
    nights = models.PositiveSmallIntegerField()
    subtotal = models.DecimalField(max_digits=12, decimal_places=2)
    cleaning_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    service_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    taxes = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_price = models.DecimalField(max_digits=12, decimal_places=2)

    status = models.CharField(max_length=20, choices=Status.choices, default=Status.CONFIRMED)
    payment_reference = models.CharField(max_length=40, blank=True, help_text="Mock payment id.")
    created_at = models.DateTimeField(auto_now_add=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-check_in"]
        indexes = [
            # Speeds up the availability (overlap) query for a listing.
            models.Index(fields=["listing", "status", "check_in", "check_out"]),
            models.Index(fields=["guest", "-check_in"]),
        ]
        constraints = [
            models.CheckConstraint(condition=models.Q(check_out__gt=models.F("check_in")), name="booking_checkout_after_checkin"),
            models.CheckConstraint(condition=models.Q(guests__gte=1), name="booking_at_least_one_guest"),
        ]

    def __str__(self):
        return f"Booking #{self.pk} {self.listing_id} {self.check_in}→{self.check_out}"
