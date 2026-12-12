from datetime import date

from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from listings.models import ListingImage
from listings.permissions import IsHost

from . import services
from .models import Booking
from .serializers import BookingCreateSerializer, BookingSerializer


def _booking_queryset():
    return Booking.objects.select_related("listing__host", "guest", "review").prefetch_related(
        Prefetch("listing__images", queryset=ListingImage.objects.order_by("position", "id"))
    )


class _BookingContextMixin:
    def get_serializer_context(self):
        return super().get_serializer_context() | {"today": date.today()}


class MyBookingsView(_BookingContextMixin, generics.ListCreateAPIView):
    """
    GET  /api/bookings/   the current guest's trips ("My Trips")
    POST /api/bookings/   {listing_id, check_in, check_out, guests} → confirmed booking (mock payment)
    """

    permission_classes = [IsAuthenticated]
    serializer_class = BookingSerializer
    pagination_class = None

    def get_queryset(self):
        return _booking_queryset().filter(guest=self.request.user).order_by("-check_in")

    def create(self, request, *args, **kwargs):
        payload = BookingCreateSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        booking = services.create_booking(guest=request.user, **payload.validated_data)
        booking = _booking_queryset().get(pk=booking.pk)
        return Response(BookingSerializer(booking, context=self.get_serializer_context()).data, status=status.HTTP_201_CREATED)


class BookingDetailView(_BookingContextMixin, generics.RetrieveAPIView):
    """GET /api/bookings/{id}/ — visible to the guest and the listing's host."""

    permission_classes = [IsAuthenticated]
    serializer_class = BookingSerializer

    def get_object(self):
        booking = get_object_or_404(_booking_queryset(), pk=self.kwargs["pk"])
        if self.request.user.id not in (booking.guest_id, booking.listing.host_id):
            raise PermissionDenied("You don't have access to this booking.")
        return booking


class CancelBookingView(_BookingContextMixin, APIView):
    """POST /api/bookings/{id}/cancel/ — guest cancels their trip, or host cancels a reservation."""

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        booking = get_object_or_404(_booking_queryset(), pk=pk)
        if request.user.id not in (booking.guest_id, booking.listing.host_id):
            raise PermissionDenied("You can't cancel this booking.")
        if booking.status == Booking.Status.CANCELLED:
            raise ValidationError({"non_field_errors": ["This booking is already cancelled."]})
        if booking.check_in <= date.today():
            raise ValidationError({"non_field_errors": ["Trips that have started can't be cancelled."]})
        booking.status = Booking.Status.CANCELLED
        booking.cancelled_at = timezone.now()
        booking.save(update_fields=["status", "cancelled_at"])
        return Response(BookingSerializer(booking, context={"today": date.today()}).data)


class HostReservationsView(_BookingContextMixin, generics.ListAPIView):
    """GET /api/host/reservations/?listing=<id> — bookings on the current host's listings."""

    permission_classes = [IsAuthenticated, IsHost]
    serializer_class = BookingSerializer
    pagination_class = None

    def get_queryset(self):
        qs = _booking_queryset().filter(listing__host=self.request.user).order_by("check_in")
        if listing_id := self.request.query_params.get("listing"):
            qs = qs.filter(listing_id=listing_id)
        return qs

