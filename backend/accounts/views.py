from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
from .serializers import MeSerializer


class DemoUserListView(generics.ListAPIView):
    """GET /api/auth/users/ — accounts shown in the frontend's "switch account" menu."""

    serializer_class = MeSerializer
    pagination_class = None
    queryset = User.objects.filter(is_active=True, is_demo_account=True).order_by("is_host", "id")


class MeView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/auth/me/ — the current (mocked) user."""

    serializer_class = MeSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class BecomeHostView(APIView):
    """POST /api/auth/me/become-host/ — a guest switches on hosting."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        if not user.is_host:
            user.is_host = True
            user.save(update_fields=["is_host"])
        return Response(MeSerializer(user).data, status=status.HTTP_200_OK)
