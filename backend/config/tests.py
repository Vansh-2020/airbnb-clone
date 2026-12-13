from unittest.mock import patch

from django.db import OperationalError
from rest_framework.test import APITestCase


class HealthCheckTests(APITestCase):
    def test_health_check_database_connected(self):
        res = self.client.get("/api/health/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(
            res.json(),
            {
                "status": "healthy",
                "database": "connected",
                "service": "wanderstay-api",
            },
        )

    def test_health_check_database_failure_returns_503_without_leaking_details(self):
        with patch("config.views.connection.cursor", side_effect=OperationalError("/secret/db.sqlite3 failed")):
            res = self.client.get("/api/health/")
        self.assertEqual(res.status_code, 503)
        self.assertEqual(
            res.json(),
            {
                "status": "unhealthy",
                "database": "disconnected",
                "service": "wanderstay-api",
            },
        )
        self.assertNotIn("/secret", res.content.decode())
