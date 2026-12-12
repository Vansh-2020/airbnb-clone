"""Read-side query helpers for listings (search, filtering, rating aggregation)."""
from datetime import date

from django.db.models import Avg, Count, Exists, F, FloatField, IntegerField, OuterRef, Prefetch, Q, QuerySet, Subquery, Value
from django.db.models.functions import ACos, Cast, Coalesce, Cos, Greatest, Least, Radians, Sin

from bookings.models import Booking

from .models import Listing, ListingImage, Review, WishlistItem


def listings_with_stats(user=None) -> QuerySet:
    """Listings annotated with rating, review count and whether `user` hearted them.

    Subqueries are used (rather than joining reviews directly) so that adding more
    joins for filters, e.g. amenities, can never inflate the counts.
    """
    reviews = Review.objects.filter(listing=OuterRef("pk")).values("listing")
    qs = (
        Listing.objects.select_related("host", "category")
        .prefetch_related(Prefetch("images", queryset=ListingImage.objects.order_by("position", "id")))
        .annotate(
            avg_rating=Subquery(reviews.annotate(a=Avg("rating")).values("a")[:1], output_field=FloatField()),
            review_count=Coalesce(
                Subquery(reviews.annotate(c=Count("id")).values("c")[:1], output_field=IntegerField()), Value(0)
            ),
        )
    )
    if user is not None and user.is_authenticated:
        qs = qs.annotate(
            is_wishlisted=Exists(WishlistItem.objects.filter(user=user, listing=OuterRef("pk")))
        )
    else:
        qs = qs.annotate(is_wishlisted=Value(False))
    return qs


def _csv(value: str | None) -> list[str]:
    return [v.strip() for v in (value or "").split(",") if v.strip()]


def _parse_date(value: str | None) -> date | None:
    if not value:
        return None
    try:
        return date.fromisoformat(value)
    except ValueError:
        return None


def _float(value):
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


EARTH_RADIUS_KM = 6371.0


def with_distance(qs: QuerySet, lat: float, lng: float) -> QuerySet:
    """Annotate `distance_km` from (lat, lng) using the spherical law of cosines.

    d = R * acos( sin(φ1)·sin(φ2) + cos(φ1)·cos(φ2)·cos(λ2 − λ1) )
    The cosine is clamped to [-1, 1] because floating-point error can push it
    just outside acos's domain. Listings without coordinates get NULL.
    """
    lat_r, lng_r = Radians(Value(lat)), Radians(Value(lng))
    row_lat = Radians(Cast("latitude", FloatField()))
    row_lng = Radians(Cast("longitude", FloatField()))
    cosine = Sin(lat_r) * Sin(row_lat) + Cos(lat_r) * Cos(row_lat) * Cos(row_lng - lng_r)
    clamped = Least(Greatest(cosine, Value(-1.0)), Value(1.0))
    return qs.annotate(distance_km=Value(EARTH_RADIUS_KM) * ACos(clamped, output_field=FloatField()))


def _int(value, default=None):
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


SORTS = {
    "recommended": ["-review_count", "-created_at"],
    "price_asc": ["price_per_night", "id"],
    "price_desc": ["-price_per_night", "id"],
    "rating": [Coalesce("avg_rating", Value(0.0)).desc(), "-review_count"],
    "newest": ["-created_at"],
}


def search_listings(params, user=None) -> QuerySet:
    """Apply the explore-page search and filters from query params.

    Supported params: location, check_in, check_out, guests, category, min_price,
    max_price, property_type (csv), room_type (csv), amenities (csv of ids),
    bedrooms, beds, bathrooms, superhost, sort, near_lat, near_lng, radius_km.

    With near_lat/near_lng ("stays near me"), each listing gets `distance_km` and
    results are ordered nearest first unless another sort is chosen.
    """
    qs = listings_with_stats(user).filter(is_active=True)

    near_lat, near_lng = _float(params.get("near_lat")), _float(params.get("near_lng"))
    near = near_lat is not None and near_lng is not None and -90 <= near_lat <= 90 and -180 <= near_lng <= 180
    if near:
        qs = with_distance(qs.exclude(latitude__isnull=True).exclude(longitude__isnull=True), near_lat, near_lng)
        if (radius := _float(params.get("radius_km"))) and radius > 0:
            qs = qs.filter(distance_km__lte=radius)

    location = (params.get("location") or "").strip()
    if location:
        # "Goa, India" → match any part against city/state/country/title
        for term in [t.strip() for t in location.split(",") if t.strip()]:
            qs = qs.filter(
                Q(city__icontains=term) | Q(state__icontains=term) | Q(country__icontains=term) | Q(title__icontains=term)
            )

    check_in, check_out = _parse_date(params.get("check_in")), _parse_date(params.get("check_out"))
    if check_in and check_out and check_out > check_in:
        clashing = Booking.objects.filter(
            listing=OuterRef("pk"),
            status=Booking.Status.CONFIRMED,
            check_in__lt=check_out,
            check_out__gt=check_in,
        )
        qs = qs.exclude(Exists(clashing))

    guests = _int(params.get("guests"))
    if guests:
        qs = qs.filter(max_guests__gte=guests)

    if category := params.get("category"):
        qs = qs.filter(category__slug=category)

    if (min_price := _int(params.get("min_price"))) is not None:
        qs = qs.filter(price_per_night__gte=min_price)
    if (max_price := _int(params.get("max_price"))) is not None:
        qs = qs.filter(price_per_night__lte=max_price)

    if types := _csv(params.get("property_type")):
        qs = qs.filter(property_type__in=types)
    if room_types := _csv(params.get("room_type")):
        qs = qs.filter(room_type__in=room_types)

    # Listing must have ALL selected amenities.
    for amenity_id in [_int(a) for a in _csv(params.get("amenities"))]:
        if amenity_id:
            qs = qs.filter(pk__in=Listing.amenities.through.objects.filter(amenity_id=amenity_id).values("listing_id"))

    for field in ("bedrooms", "beds"):
        if (n := _int(params.get(field))) is not None and n > 0:
            qs = qs.filter(**{f"{field}__gte": n})
    if (baths := _int(params.get("bathrooms"))) is not None and baths > 0:
        qs = qs.filter(bathrooms__gte=baths)

    if params.get("superhost") in ("1", "true"):
        qs = qs.filter(host__is_superhost=True)

    sort = params.get("sort")
    if near and not sort:
        return qs.order_by(F("distance_km").asc(nulls_last=True), "id")
    return qs.order_by(*SORTS.get(sort or "recommended", SORTS["recommended"]))
