from django.urls import path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter(trailing_slash=True)
router.register("listings", views.ListingViewSet, basename="listing")

urlpatterns = [
    path("categories/", views.CategoryListView.as_view(), name="categories"),
    path("amenities/", views.AmenityListView.as_view(), name="amenities"),
    path("host/listings/", views.HostListingsView.as_view(), name="host-listings"),
    path("wishlist/", views.WishlistView.as_view(), name="wishlist"),
    path("wishlist/<int:listing_id>/", views.WishlistItemView.as_view(), name="wishlist-item"),
    path("uploads/", views.ImageUploadView.as_view(), name="uploads"),
] + router.urls
