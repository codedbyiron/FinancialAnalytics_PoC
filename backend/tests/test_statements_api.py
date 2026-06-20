from datetime import datetime
from unittest.mock import patch

from app.models import BankStatement, Transaction


def test_list_statements_includes_transaction_count(client, auth_headers, db_session):
    statement = BankStatement(
        user_id=1,
        file_name="june.pdf",
        s3_key="users/1/statements/test.pdf",
        file_type="pdf",
        status="processed",
    )
    db_session.add(statement)
    db_session.commit()
    db_session.refresh(statement)

    db_session.add_all(
        [
            Transaction(
                user_id=1,
                statement_id=statement.id,
                transaction_date=datetime(2026, 6, 10),
                description="UPI/103458990494/DR/SP",
                amount=139.0,
                transaction_type="debit",
                category="Miscellaneous",
            ),
            Transaction(
                user_id=1,
                statement_id=statement.id,
                transaction_date=datetime(2026, 6, 11),
                description="UPI/616270412304/DR/S",
                amount=147.0,
                transaction_type="debit",
                category="Miscellaneous",
            ),
        ]
    )
    db_session.commit()

    with patch("app.services.statement_service.S3StorageService.generate_presigned_url", return_value="https://example.com"):
        response = client.get("/api/statements", headers=auth_headers)

    assert response.status_code == 200
    payload = response.json()
    assert len(payload) == 1
    assert payload[0]["transaction_count"] == 2


def test_download_statement_returns_file(client, auth_headers, db_session):
    statement = BankStatement(
        user_id=1,
        file_name="june.pdf",
        s3_key="users/1/statements/test.pdf",
        file_type="pdf",
        status="processed",
    )
    db_session.add(statement)
    db_session.commit()
    db_session.refresh(statement)

    with patch(
        "app.services.statement_service.S3StorageService.download_file",
        return_value=b"%PDF-1.4 test",
    ):
        response = client.get(f"/api/statements/{statement.id}/download", headers=auth_headers)

    assert response.status_code == 200
    assert response.content == b"%PDF-1.4 test"
    assert response.headers["content-type"] == "application/pdf"
    assert "attachment" in response.headers["content-disposition"]


def test_reset_statements_uses_all_endpoint(client, auth_headers, db_session):
    statement = BankStatement(
        user_id=1,
        file_name="june.pdf",
        s3_key="users/1/statements/test.pdf",
        file_type="pdf",
        status="processed",
    )
    db_session.add(statement)
    db_session.commit()

    response = client.delete("/api/statements/all", headers=auth_headers)

    assert response.status_code == 200
    assert response.json()["statements_deleted"] == 1


def test_delete_single_statement_removes_transactions(client, auth_headers, db_session):
    statement = BankStatement(
        user_id=1,
        file_name="june.pdf",
        s3_key="users/1/statements/test.pdf",
        file_type="pdf",
        status="processed",
    )
    db_session.add(statement)
    db_session.commit()
    db_session.refresh(statement)

    db_session.add(
        Transaction(
            user_id=1,
            statement_id=statement.id,
            transaction_date=datetime(2026, 6, 10),
            description="UPI/103458990494/DR/SP",
            amount=139.0,
            transaction_type="debit",
            category="Miscellaneous",
        )
    )
    db_session.commit()

    with patch("app.services.statement_service.S3StorageService.delete_file"):
        response = client.delete(f"/api/statements/{statement.id}", headers=auth_headers)

    assert response.status_code == 200
    assert response.json()["transactions_deleted"] == 1

    remaining_statements = db_session.query(BankStatement).count()
    remaining_transactions = db_session.query(Transaction).count()
    assert remaining_statements == 0
    assert remaining_transactions == 0
