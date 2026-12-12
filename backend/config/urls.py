from django.conf import settings
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path, re_path
from django.views.static import serve


def health(_request):
    return JsonResponse({"status": "ok"})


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


urlpatterns = [
    path("", api_root),
    path("api/", api_root),
    path("admin/", admin.site.urls),
    path("api/health/", health),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("listings.urls")),
    path("api/", include("bookings.urls")),
    # Serve uploaded photos. Fine for a demo; use object storage (S3/Cloudinary) at scale.
    re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT}),
]
