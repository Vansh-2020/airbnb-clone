"""Custom Django storage backends for cloud image uploads."""

import os
from pathlib import PurePosixPath

import cloudinary
import cloudinary.uploader
import cloudinary.utils
from django.core.files.storage import Storage
from django.utils.deconstruct import deconstructible


@deconstructible
class CloudinaryMediaStorage(Storage):
    """Django 6 compatible Storage backend backed by Cloudinary's upload API."""

    def __init__(self, folder: str | None = None):
        self.folder = (folder if folder is not None else os.getenv("CLOUDINARY_FOLDER", "wanderstay")).strip("/")
        self._url_cache: dict[str, str] = {}
        self._configured = False

    def _ensure_configured(self):
        if self._configured:
            return
        cloudinary_url = os.getenv("CLOUDINARY_URL", "").strip()
        if cloudinary_url:
            cloudinary.config(cloudinary_url=cloudinary_url, secure=True)
        else:
            cloudinary.config(
                cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME", "").strip(),
                api_key=os.getenv("CLOUDINARY_API_KEY", "").strip(),
                api_secret=os.getenv("CLOUDINARY_API_SECRET", "").strip(),
                secure=True,
            )
        self._configured = True

    def _save(self, name, content):
        self._ensure_configured()
        if hasattr(content, "seek"):
            content.seek(0)
        stem = str(PurePosixPath(name.replace("\\", "/")).with_suffix("")).lstrip("/")
        public_id = f"{self.folder}/{stem}" if self.folder else stem
        result = cloudinary.uploader.upload(
            content,
            public_id=public_id,
            resource_type="image",
            overwrite=True,
            unique_filename=False,
            use_filename=False,
        )
        stored_public_id = result["public_id"]
        fmt = result.get("format")
        stored_name = f"{stored_public_id}.{fmt}" if fmt else stored_public_id
        if result.get("secure_url"):
            self._url_cache[stored_name] = result["secure_url"]
        return stored_name

    def exists(self, name):
        # ImageUploadView generates unique UUID filenames, so skip extra remote checks.
        return False

    def url(self, name):
        if name in self._url_cache:
            return self._url_cache[name]
        self._ensure_configured()
        url, _ = cloudinary.utils.cloudinary_url(name, secure=True)
        return url

    def delete(self, name):
        self._ensure_configured()
        public_id = str(PurePosixPath(name).with_suffix(""))
        cloudinary.uploader.destroy(public_id, resource_type="image")
