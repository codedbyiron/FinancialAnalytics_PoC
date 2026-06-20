import json
from unittest.mock import MagicMock, patch

from app.secrets.aws_secrets import fetch_secret, map_secret_values


@patch("app.secrets.aws_secrets.boto3.client")
def test_fetch_secret(mock_boto_client):
    mock_client = MagicMock()
    mock_boto_client.return_value = mock_client
    mock_client.get_secret_value.return_value = {
        "SecretString": json.dumps(
            {
                "database_url": "postgresql://user:pass@host:5432/db",
                "jwt_secret_key": "super-secret",
                "openai_api_key": "sk-test",
            }
        )
    }

    payload = fetch_secret("expense-tracker/production/app-secrets", "ap-south-1")
    mapped = map_secret_values(payload)

    assert mapped["database_url"] == "postgresql://user:pass@host:5432/db"
    assert mapped["jwt_secret_key"] == "super-secret"
    assert mapped["openai_api_key"] == "sk-test"
