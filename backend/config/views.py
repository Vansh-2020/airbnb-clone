from django.db import connection
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthCheckView(APIView):
    """GET /api/health/ — verify database connectivity for Render health checks."""

    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, _request):
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()
        except Exception:
            return Response(
                {
                    "status": "unhealthy",
                    "database": "disconnected",
                    "service": "wanderstay-api",
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(
            {
                "status": "healthy",
                "database": "connected",
                "service": "wanderstay-api",
            },
            status=status.HTTP_200_OK,
        )
