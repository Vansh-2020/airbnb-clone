from django.urls import path

from . import views

urlpatterns = [
    path("users/", views.DemoUserListView.as_view(), name="demo-users"),
    path("me/", views.MeView.as_view(), name="me"),
    path("me/become-host/", views.BecomeHostView.as_view(), name="become-host"),
]
