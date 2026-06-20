import json
import logging
from typing import Any

import boto3
from botocore.exceptions import ClientError

logger = logging.getLogger(__name__)

SECRET_KEY_MAP = {
    "database_url": "database_url",
    "jwt_secret_key": "jwt_secret_key",
    "openai_api_key": "openai_api_key",
}


def fetch_secret(secret_name: str, region: str) -> dict[str, Any]:
    client = boto3.client("secretsmanager", region_name=region)
    try:
        response = client.get_secret_value(SecretId=secret_name)
    except ClientError as exc:
        logger.error("Failed to fetch secret name=%s error=%s", secret_name, exc)
        raise

    secret_string = response.get("SecretString")
    if not secret_string:
        raise ValueError(f"Secret {secret_name} has no SecretString value")

    payload = json.loads(secret_string)
    if not isinstance(payload, dict):
        raise ValueError(f"Secret {secret_name} must contain a JSON object")

    logger.info("Loaded secrets from AWS Secrets Manager name=%s", secret_name)
    return payload


def map_secret_values(payload: dict[str, Any]) -> dict[str, Any]:
    mapped: dict[str, Any] = {}
    for secret_key, settings_key in SECRET_KEY_MAP.items():
        value = payload.get(secret_key)
        if value:
            mapped[settings_key] = value
    return mapped
