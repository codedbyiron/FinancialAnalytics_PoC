import logging

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.ai.categorizer import CategorizationService
from app.utils.merchants import match_user_merchant_rule
from app.models import Transaction
from app.repositories import MerchantRuleRepository, StatementRepository, TransactionRepository
from app.services.duplicate_service import DuplicateDetectionService
from app.services.parser_service import StatementParserService
from app.storage.s3 import S3StorageService

logger = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = {"pdf", "csv", "xlsx", "xls"}
CONTENT_TYPES = {
    "pdf": "application/pdf",
    "csv": "text/csv",
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "xls": "application/vnd.ms-excel",
}


class StatementService:
    def __init__(self, db: Session):
        self.db = db
        self.statement_repo = StatementRepository(db)
        self.transaction_repo = TransactionRepository(db)
        self.storage = S3StorageService()
        self.parser = StatementParserService()
        self.categorizer = CategorizationService()
        self.duplicate_detector = DuplicateDetectionService()

    def upload_statement(
        self,
        user_id: int,
        file: UploadFile,
        max_size_bytes: int,
        pdf_password: str | None = None,
    ) -> dict:
        extension = self._validate_file(file)
        file_bytes = file.file.read()

        if len(file_bytes) > max_size_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File exceeds maximum size of {max_size_bytes // (1024 * 1024)}MB",
            )

        s3_key = self.storage.upload_file(
            file_bytes=file_bytes,
            file_name=file.filename or f"statement.{extension}",
            content_type=CONTENT_TYPES.get(extension, "application/octet-stream"),
            user_id=user_id,
        )

        statement = self.statement_repo.create(
            user_id=user_id,
            file_name=file.filename or f"statement.{extension}",
            s3_key=s3_key,
            file_type=extension,
            status="processing",
        )

        try:
            parsed, bank_name = self.parser.parse_with_metadata(file_bytes, extension, pdf_password=pdf_password)
            stored_count, learned_count = self._store_transactions(user_id, statement.id, parsed)
            self.statement_repo.update_status(statement, "processed", bank_name=bank_name)
            logger.info(
                "Processed statement id=%s transactions=%s learned=%s",
                statement.id,
                stored_count,
                learned_count,
            )
        except Exception as exc:
            self.statement_repo.update_status(statement, "failed")
            logger.exception("Statement processing failed id=%s", statement.id)
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Failed to process statement: {exc}",
            ) from exc

        download_url = self.storage.generate_presigned_url(s3_key)
        return {
            "statement": statement,
            "transactions_imported": stored_count,
            "learned_category_count": learned_count,
            "download_url": download_url,
        }

    def list_statements(self, user_id: int) -> list[dict]:
        statements = self.statement_repo.list_by_user(user_id)
        counts = self.transaction_repo.count_by_statement_ids(user_id, [statement.id for statement in statements])
        result = []
        for statement in statements:
            download_url = None
            try:
                download_url = self.storage.generate_presigned_url(statement.s3_key)
            except Exception:
                logger.warning("Could not generate URL for statement id=%s", statement.id)
            result.append(
                {
                    "statement": statement,
                    "download_url": download_url,
                    "transaction_count": counts.get(statement.id, 0),
                }
            )
        return result

    def delete_statement(self, user_id: int, statement_id: int) -> dict:
        statement = self.statement_repo.get_by_id_for_user(statement_id, user_id)
        if not statement:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Statement not found")

        transactions_deleted = self.transaction_repo.delete_for_statement(statement_id, user_id)
        s3_key = statement.s3_key
        self.statement_repo.delete(statement)

        try:
            self.storage.delete_file(s3_key)
        except Exception:
            logger.warning("Could not delete S3 object for statement id=%s", statement_id)

        return {
            "statement_id": statement_id,
            "transactions_deleted": transactions_deleted,
        }

    def download_statement(self, user_id: int, statement_id: int) -> tuple[bytes, str, str]:
        statement = self.statement_repo.get_by_id_for_user(statement_id, user_id)
        if not statement:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Statement not found")

        try:
            file_bytes = self.storage.download_file(statement.s3_key)
        except Exception as exc:
            logger.exception("Failed to download statement id=%s", statement_id)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Failed to download statement file: {exc}",
            ) from exc

        content_type = CONTENT_TYPES.get(statement.file_type, "application/octet-stream")
        return file_bytes, statement.file_name, content_type

    def reset_user_data(self, user_id: int) -> dict:
        transactions_deleted = self.transaction_repo.delete_all_for_user(user_id)
        statements_deleted = self.statement_repo.delete_all_for_user(user_id)
        return {
            "transactions_deleted": transactions_deleted,
            "statements_deleted": statements_deleted,
        }

    def _store_transactions(self, user_id: int, statement_id: int, parsed_transactions) -> tuple[int, int]:
        stored = 0
        learned_count = 0
        to_create: list[Transaction] = []
        user_rules = MerchantRuleRepository(self.db).get_rules_map(user_id)

        for parsed in parsed_transactions:
            if parsed.amount <= 0:
                continue

            candidates = self.transaction_repo.find_potential_duplicates(
                user_id=user_id,
                transaction_date=parsed.date,
                amount=parsed.amount,
                transaction_type=parsed.type,
                description=parsed.description,
            )
            if self.duplicate_detector.is_duplicate(
                parsed.description,
                candidates,
                lambda t: t.description,
            ):
                continue

            rule_category = match_user_merchant_rule(parsed.description, user_rules)
            if rule_category:
                category = rule_category
                learned_count += 1
            else:
                category = self.categorizer.categorize(parsed.description, user_rules=user_rules)

            to_create.append(
                Transaction(
                    user_id=user_id,
                    statement_id=statement_id,
                    transaction_date=parsed.date,
                    description=parsed.description,
                    amount=parsed.amount,
                    transaction_type=parsed.type,
                    balance=parsed.balance,
                    category=category,
                )
            )
            stored += 1

        if to_create:
            self.transaction_repo.bulk_create(to_create)
        return stored, learned_count

    def _validate_file(self, file: UploadFile) -> str:
        if not file.filename:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename is required")

        extension = file.filename.rsplit(".", 1)[-1].lower()
        if extension not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported file type. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
            )
        return extension
