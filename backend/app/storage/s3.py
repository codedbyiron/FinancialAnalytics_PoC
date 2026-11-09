import logging
import uuid
from io import BytesIO

import boto3
from botocore.exceptions import ClientError

from app.config import get_settings
from app.storage.local import LocalStorageService

logger = logging.getLogger(__name__)
settings = get_settings()


def _aws_credentials_available() -> bool:
    if settings.aws_access_key_id and settings.aws_secret_access_key:
        return True
    return boto3.Session().get_credentials() is not None


class S3StorageService:
    def __init__(self):
        backend = settings.storage_backend.strip().lower()
        use_local = backend == "local" or (backend != "s3" and not _aws_credentials_available())
        self._local = LocalStorageService() if use_local else None
        if self._local:
            logger.info("Statement storage is local directory=%s", self._local.root)
            self.client = None
            self.bucket = ""
            return

        self.bucket = settings.s3_bucket_name
        client_kwargs: dict = {"region_name": settings.aws_region}
        if settings.aws_access_key_id and settings.aws_secret_access_key:
            client_kwargs["aws_access_key_id"] = settings.aws_access_key_id
            client_kwargs["aws_secret_access_key"] = settings.aws_secret_access_key
        self.client = boto3.client("s3", **client_kwargs)

    def upload_file(self, file_bytes: bytes, file_name: str, content_type: str, user_id: int) -> str:
        if self._local:
            return self._local.upload_file(file_bytes, file_name, content_type, user_id)
        extension = file_name.rsplit(".", 1)[-1].lower()
        s3_key = f"users/{user_id}/statements/{uuid.uuid4()}.{extension}"

        self.client.put_object(
            Bucket=self.bucket,
            Key=s3_key,
            Body=file_bytes,
            ContentType=content_type,
            ServerSideEncryption="AES256",
        )
        logger.info("Uploaded file to S3 key=%s user_id=%s", s3_key, user_id)
        return s3_key

    def download_file(self, s3_key: str) -> bytes:
        if self._local:
            return self._local.download_file(s3_key)
        response = self.client.get_object(Bucket=self.bucket, Key=s3_key)
        return response["Body"].read()

    def delete_file(self, s3_key: str) -> None:
        if self._local:
            self._local.delete_file(s3_key)
            return
        try:
            self.client.delete_object(Bucket=self.bucket, Key=s3_key)
            logger.info("Deleted file from S3 key=%s", s3_key)
        except ClientError as exc:
            logger.error("Failed to delete S3 object key=%s error=%s", s3_key, exc)
            raise

    def generate_presigned_url(self, s3_key: str) -> str:
        if self._local:
            return self._local.generate_presigned_url(s3_key)
        try:
            return self.client.generate_presigned_url(
                "get_object",
                Params={"Bucket": self.bucket, "Key": s3_key},
                ExpiresIn=settings.s3_signed_url_expiry_seconds,
            )
        except ClientError as exc:
            logger.error("Failed to generate presigned URL for key=%s error=%s", s3_key, exc)
            raise

    def get_file_stream(self, s3_key: str) -> BytesIO:
        return BytesIO(self.download_file(s3_key))
