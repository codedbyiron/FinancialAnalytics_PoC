import logging
import uuid
from io import BytesIO
from pathlib import Path

logger = logging.getLogger(__name__)

DEFAULT_ROOT = Path(__file__).resolve().parents[2] / "local_storage"


class LocalStorageService:
    def __init__(self, root: Path | None = None):
        self.root = (root or DEFAULT_ROOT).resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def upload_file(self, file_bytes: bytes, file_name: str, content_type: str, user_id: int) -> str:
        del content_type
        extension = file_name.rsplit(".", 1)[-1].lower()
        key = f"users/{user_id}/statements/{uuid.uuid4()}.{extension}"
        path = self._path_for(key)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(file_bytes)
        logger.info("Stored statement locally path=%s user_id=%s", path, user_id)
        return key

    def download_file(self, key: str) -> bytes:
        return self._path_for(key).read_bytes()

    def delete_file(self, key: str) -> None:
        path = self._path_for(key)
        if path.exists():
            path.unlink()
            logger.info("Deleted local statement path=%s", path)

    def generate_presigned_url(self, key: str) -> str:
        del key
        return ""

    def get_file_stream(self, key: str) -> BytesIO:
        return BytesIO(self.download_file(key))

    def _path_for(self, key: str) -> Path:
        relative = Path(key)
        if relative.is_absolute() or any(part == ".." for part in relative.parts):
            raise ValueError("Invalid storage key")
        path = (self.root / relative).resolve()
        if not path.is_relative_to(self.root):
            raise ValueError("Invalid storage key")
        return path
