from rest_framework import permissions


class IsHost(permissions.BasePermission):
    message = "Switch on hosting to manage listings."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_host)


class IsListingOwnerOrReadOnly(permissions.BasePermission):
    """Anyone can read a listing; only its host can change or delete it."""

    message = "Only the host of this listing can do that."

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.host_id == getattr(request.user, "id", None)
