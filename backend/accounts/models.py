from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """A person on the platform. Every user can travel (guest); hosts can also list homes.

    Extends Django's built-in user so we keep username/email/password fields and
    the admin integration, and add the marketplace-specific profile fields.
    """

    is_host = models.BooleanField(default=False, help_text="Can create and manage listings.")
    is_superhost = models.BooleanField(default=False)
    avatar_url = models.URLField(blank=True)
    bio = models.TextField(blank=True)
    city = models.CharField(max_length=100, blank=True)
    languages = models.CharField(max_length=200, blank=True, help_text="Comma separated, e.g. 'English, Hindi'")
    response_rate = models.PositiveSmallIntegerField(default=100)
    is_demo_account = models.BooleanField(
        default=False, help_text="Shown in the frontend's mocked 'switch account' menu."
    )

    class Meta:
        ordering = ["id"]

    @property
    def display_name(self) -> str:
        return self.first_name or self.username

    def __str__(self) -> str:
        return self.get_full_name() or self.username
