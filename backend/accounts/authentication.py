"""Mocked authentication.

The assignment allows simplified auth as long as there is a notion of guest vs host.
The frontend has a "switch account" menu; it sends the chosen user's id in the
`X-User-Id` header and this class turns it into `request.user`.

Swapping this for real auth (session, JWT) only means replacing this one class in
settings.REST_FRAMEWORK, because every view relies on `request.user`.
"""
from rest_framework import authentication, exceptions

from .models import User


class MockHeaderAuthentication(authentication.BaseAuthentication):
    header = "HTTP_X_USER_ID"

    def authenticate(self, request):
        raw_id = request.META.get(self.header)
        if not raw_id:
            return None  # anonymous; endpoints that need a user will return 401
        try:
            user = User.objects.get(pk=int(raw_id), is_active=True)
        except (ValueError, User.DoesNotExist):
            raise exceptions.AuthenticationFailed("Unknown user. Please switch account.")
        return (user, None)

    def authenticate_header(self, request):
        # Makes DRF answer 401 (not 403) when a protected endpoint is called anonymously.
        return "X-User-Id"
