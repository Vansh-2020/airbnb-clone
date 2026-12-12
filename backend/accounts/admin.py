from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class WanderstayUserAdmin(UserAdmin):
    list_display = ["username", "email", "first_name", "is_host", "is_superhost", "is_staff"]
    list_filter = ["is_host", "is_superhost", "is_staff"]
    fieldsets = UserAdmin.fieldsets + (
        ("Marketplace profile", {
            "fields": ("is_host", "is_superhost", "avatar_url", "bio", "city", "languages", "response_rate"),
        }),
    )
