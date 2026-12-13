from django.conf import settings
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path, re_path
from django.views.static import serve

from .views import HealthCheckView


def api_root(request):
    """Landing response for the bare API domain, so visiting it isn't a 404."""
    base = request.build_absolute_uri("/api/")
    return JsonResponse({
        "name": "Wanderstay API",
        "docs": "See README.md in the repository for the full API overview.",
        "endpoints": {
            "health": f"{base}health/",
            "listings": f"{base}listings/",
            "categories": f"{base}categories/",
            "amenities": f"{base}amenities/",
            "demo_users": f"{base}auth/users/",
        },
    })


def media_serve(request, path):
    response = serve(request, path, document_root=settings.MEDIA_ROOT)
    if response.status_code == 200:
        response.setdefault("Cache-Control", "public, max-age=86400")
    return response


urlpatterns = [
    path("", api_root),
    path("api/", api_root),
    path("admin/", admin.site.urls),
    path("api/health/", HealthCheckView.as_view(), name="health"),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("listings.urls")),
    path("api/", include("bookings.urls")),
    # Serve uploaded photos from MEDIA_ROOT (e.g. /data/media on Render Persistent Disk).
    re_path(r"^media/(?P<path>.*)$", media_serve),
]
