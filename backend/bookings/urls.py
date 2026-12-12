from django.urls import path

from . import views

urlpatterns = [
    path("bookings/", views.MyBookingsView.as_view(), name="my-bookings"),
    path("bookings/<int:pk>/", views.BookingDetailView.as_view(), name="booking-detail"),
    path("bookings/<int:pk>/cancel/", views.CancelBookingView.as_view(), name="booking-cancel"),
    path("host/reservations/", views.HostReservationsView.as_view(), name="host-reservations"),
]
