"""Booking business rules, kept out of views so they are easy to test and reuse.

- `quote()` works out the price breakdown shown on the listing page and checkout.
- `overlapping_bookings()` is the single source of truth for availability.
- `create_booking()` validates everything and saves inside a transaction.
"""
import uuid
from dataclasses import asdict, dataclass
from datetime import date, timedelta
from decimal import ROUND_HALF_UP, Decimal

from django.conf import settings
from django.db import transaction
from django.db.models import QuerySet
from rest_framework.exceptions import ValidationError

from .models import Booking

MAX_NIGHTS = 90
MAX_DAYS_AHEAD = 365


def _money(value: Decimal) -> Decimal:
    return value.quantize(Decimal("1"), rounding=ROUND_HALF_UP)


@dataclass
class Quote:
    nightly_price: Decimal
    nights: int
    subtotal: Decimal
    cleaning_fee: Decimal
    service_fee: Decimal
    taxes: Decimal
    total_price: Decimal

    def as_dict(self):
        return {k: (float(v) if isinstance(v, Decimal) else v) for k, v in asdict(self).items()}


def quote(listing, check_in: date, check_out: date) -> Quote:
    nights = (check_out - check_in).days
    subtotal = listing.price_per_night * nights
    service_fee = _money(subtotal * Decimal(str(settings.SERVICE_FEE_RATE)))
    taxes = _money((subtotal + listing.cleaning_fee) * Decimal(str(settings.TAX_RATE)))
    total = subtotal + listing.cleaning_fee + service_fee + taxes
    return Quote(
        nightly_price=listing.price_per_night,
        nights=nights,
        subtotal=_money(subtotal),
        cleaning_fee=_money(listing.cleaning_fee),
        service_fee=service_fee,
        taxes=taxes,
        total_price=_money(total),
    )


def overlapping_bookings(listing, check_in: date, check_out: date) -> QuerySet:
    """Confirmed bookings that clash with [check_in, check_out).

    Two half-open ranges overlap when each starts before the other ends. Using
    strict `<`/`>` means a guest can check in on the day the previous guest
    checks out, just like on Airbnb.
    """
    return Booking.objects.filter(
        listing=listing,
        status=Booking.Status.CONFIRMED,
        check_in__lt=check_out,
        check_out__gt=check_in,
    )


def validate_stay(listing, check_in: date, check_out: date, guests: int, *, today: date | None = None) -> None:
    today = today or date.today()
    errors = {}
    if check_in < today:
        errors["check_in"] = ["Check-in can't be in the past."]
    if check_out <= check_in:
        errors["check_out"] = ["Check-out must be after check-in."]
    elif (check_out - check_in).days > MAX_NIGHTS:
        errors["check_out"] = [f"Stays are limited to {MAX_NIGHTS} nights."]
    if check_in > today + timedelta(days=MAX_DAYS_AHEAD):
        errors["check_in"] = ["Bookings open up to one year ahead."]
    if guests < 1:
        errors["guests"] = ["At least one guest is required."]
    elif guests > listing.max_guests:
        errors["guests"] = [f"This place allows up to {listing.max_guests} guests."]
    if errors:
        raise ValidationError(errors)


def create_booking(*, listing, guest, check_in: date, check_out: date, guests: int) -> Booking:
    if not listing.is_active:
        raise ValidationError({"listing": ["This listing is not accepting bookings."]})
    if listing.host_id == guest.id:
        raise ValidationError({"listing": ["You can't book your own listing."]})
    validate_stay(listing, check_in, check_out, guests)

    with transaction.atomic():
        # Re-check inside the transaction so two requests can't both grab the same dates.
        # (select_for_update is a no-op on SQLite, whose writes are serialised anyway.)
        if overlapping_bookings(listing, check_in, check_out).select_for_update().exists():
            raise ValidationError({"non_field_errors": ["Those dates are no longer available."]})
        q = quote(listing, check_in, check_out)
        return Booking.objects.create(
            listing=listing,
            guest=guest,
            check_in=check_in,
            check_out=check_out,
            guests=guests,
            nightly_price=q.nightly_price,
            nights=q.nights,
            subtotal=q.subtotal,
            cleaning_fee=q.cleaning_fee,
            service_fee=q.service_fee,
            taxes=q.taxes,
            total_price=q.total_price,
            payment_reference=f"MOCK-{uuid.uuid4().hex[:10].upper()}",
        )


def booked_ranges(listing, *, from_date: date | None = None) -> list[dict]:
    """Upcoming confirmed date ranges, used to grey out days on the calendar."""
    from_date = from_date or date.today()
    qs = Booking.objects.filter(
        listing=listing, status=Booking.Status.CONFIRMED, check_out__gt=from_date
    ).order_by("check_in").values("check_in", "check_out")
    return [{"start": r["check_in"].isoformat(), "end": r["check_out"].isoformat()} for r in qs]
