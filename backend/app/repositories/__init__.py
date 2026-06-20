from datetime import datetime, timezone

from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.models import BankStatement, CustomCategory, MerchantRule, PasswordResetToken, Transaction, User


class UserRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_email(self, email: str) -> User | None:
        return self.db.query(User).filter(User.email == email).first()

    def get_by_id(self, user_id: int) -> User | None:
        return self.db.query(User).filter(User.id == user_id).first()

    def create(self, email: str, password_hash: str, full_name: str | None = None) -> User:
        user = User(email=email, password_hash=password_hash, full_name=full_name)
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def update_profile(self, user: User, **fields) -> User:
        for key, value in fields.items():
            if key == "full_name" and value is not None:
                value = value.strip() or None
            if key in {"monthly_income", "monthly_savings_goal", "monthly_rent", "monthly_emi"} and value is not None:
                value = float(value)
            setattr(user, key, value)
        self.db.commit()
        self.db.refresh(user)
        return user

    def update_password(self, user: User, password_hash: str) -> User:
        user.password_hash = password_hash
        self.db.commit()
        self.db.refresh(user)
        return user


class PasswordResetRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, user_id: int, token_hash: str, expires_at) -> PasswordResetToken:
        self.invalidate_for_user(user_id)
        token = PasswordResetToken(user_id=user_id, token_hash=token_hash, expires_at=expires_at)
        self.db.add(token)
        self.db.commit()
        self.db.refresh(token)
        return token

    def get_valid(self, token_hash: str) -> PasswordResetToken | None:
        now = datetime.now(timezone.utc)
        return (
            self.db.query(PasswordResetToken)
            .filter(
                PasswordResetToken.token_hash == token_hash,
                PasswordResetToken.used_at.is_(None),
                PasswordResetToken.expires_at > now,
            )
            .first()
        )

    def mark_used(self, token: PasswordResetToken) -> None:
        token.used_at = datetime.now(timezone.utc)
        self.db.commit()

    def invalidate_for_user(self, user_id: int) -> None:
        (
            self.db.query(PasswordResetToken)
            .filter(PasswordResetToken.user_id == user_id, PasswordResetToken.used_at.is_(None))
            .update({"used_at": datetime.now(timezone.utc)}, synchronize_session=False)
        )
        self.db.commit()


class StatementRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(
        self,
        user_id: int,
        file_name: str,
        s3_key: str,
        file_type: str,
        status: str = "pending",
        bank_name: str | None = None,
    ) -> BankStatement:
        statement = BankStatement(
            user_id=user_id,
            file_name=file_name,
            s3_key=s3_key,
            file_type=file_type,
            status=status,
            bank_name=bank_name,
        )
        self.db.add(statement)
        self.db.commit()
        self.db.refresh(statement)
        return statement

    def list_by_user(self, user_id: int) -> list[BankStatement]:
        return (
            self.db.query(BankStatement)
            .filter(BankStatement.user_id == user_id)
            .order_by(BankStatement.uploaded_at.desc())
            .all()
        )

    def get_by_id_for_user(self, statement_id: int, user_id: int) -> BankStatement | None:
        return (
            self.db.query(BankStatement)
            .filter(BankStatement.id == statement_id, BankStatement.user_id == user_id)
            .first()
        )

    def update_status(
        self, statement: BankStatement, status: str, bank_name: str | None = None
    ) -> BankStatement:
        statement.status = status
        if bank_name:
            statement.bank_name = bank_name
        self.db.commit()
        self.db.refresh(statement)
        return statement

    def delete(self, statement: BankStatement) -> None:
        self.db.delete(statement)
        self.db.commit()

    def delete_all_for_user(self, user_id: int) -> int:
        deleted = (
            self.db.query(BankStatement)
            .filter(BankStatement.user_id == user_id)
            .delete(synchronize_session=False)
        )
        self.db.commit()
        return deleted


class TransactionRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, transaction: Transaction) -> Transaction:
        self.db.add(transaction)
        self.db.commit()
        self.db.refresh(transaction)
        return transaction

    def bulk_create(self, transactions: list[Transaction]) -> list[Transaction]:
        self.db.add_all(transactions)
        self.db.commit()
        for txn in transactions:
            self.db.refresh(txn)
        return transactions

    def list_by_user(self, user_id: int, limit: int = 500) -> list[Transaction]:
        return (
            self.db.query(Transaction)
            .options(joinedload(Transaction.statement))
            .filter(Transaction.user_id == user_id)
            .order_by(Transaction.transaction_date.desc())
            .limit(limit)
            .all()
        )

    def get_by_id_for_user(self, transaction_id: int, user_id: int) -> Transaction | None:
        return (
            self.db.query(Transaction)
            .options(joinedload(Transaction.statement))
            .filter(Transaction.id == transaction_id, Transaction.user_id == user_id)
            .first()
        )

    def update_category(self, transaction: Transaction, category: str) -> Transaction:
        transaction.category = category
        self.db.commit()
        self.db.refresh(transaction)
        return transaction

    def search_for_user(
        self,
        user_id: int,
        keyword: str | None = None,
        category: str | None = None,
        limit: int = 50,
    ) -> list[Transaction]:
        query = self.db.query(Transaction).options(joinedload(Transaction.statement)).filter(Transaction.user_id == user_id)
        if keyword:
            query = query.filter(Transaction.description.ilike(f"%{keyword}%"))
        if category:
            query = query.filter(Transaction.category == category)
        return query.order_by(Transaction.transaction_date.desc()).limit(limit).all()

    def find_potential_duplicates(
        self,
        user_id: int,
        transaction_date,
        amount: float,
        transaction_type: str,
        description: str,
    ) -> list[Transaction]:
        return (
            self.db.query(Transaction)
            .filter(
                Transaction.user_id == user_id,
                Transaction.transaction_date == transaction_date,
                Transaction.amount == amount,
                Transaction.transaction_type == transaction_type,
            )
            .all()
        )

    def get_for_dashboard(self, user_id: int) -> list[Transaction]:
        return (
            self.db.query(Transaction)
            .options(joinedload(Transaction.statement))
            .filter(Transaction.user_id == user_id)
            .all()
        )

    def count_by_statement_ids(self, user_id: int, statement_ids: list[int]) -> dict[int, int]:
        if not statement_ids:
            return {}

        rows = (
            self.db.query(Transaction.statement_id, func.count(Transaction.id))
            .filter(Transaction.user_id == user_id, Transaction.statement_id.in_(statement_ids))
            .group_by(Transaction.statement_id)
            .all()
        )
        return {statement_id: count for statement_id, count in rows}

    def delete_for_statement(self, statement_id: int, user_id: int) -> int:
        deleted = (
            self.db.query(Transaction)
            .filter(Transaction.user_id == user_id, Transaction.statement_id == statement_id)
            .delete(synchronize_session=False)
        )
        self.db.commit()
        return deleted

    def delete_all_for_user(self, user_id: int) -> int:
        deleted = (
            self.db.query(Transaction)
            .filter(Transaction.user_id == user_id)
            .delete(synchronize_session=False)
        )
        self.db.commit()
        return deleted

    def list_distinct_categories(self, user_id: int) -> list[str]:
        rows = (
            self.db.query(Transaction.category)
            .filter(Transaction.user_id == user_id)
            .distinct()
            .order_by(Transaction.category.asc())
            .all()
        )
        return [row[0] for row in rows]


class CustomCategoryRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_by_user(self, user_id: int) -> list[CustomCategory]:
        return (
            self.db.query(CustomCategory)
            .filter(CustomCategory.user_id == user_id)
            .order_by(CustomCategory.name.asc())
            .all()
        )

    def get_by_name(self, user_id: int, name: str) -> CustomCategory | None:
        return (
            self.db.query(CustomCategory)
            .filter(CustomCategory.user_id == user_id, CustomCategory.name == name)
            .first()
        )

    def create(self, user_id: int, name: str, base_category: str | None = None) -> CustomCategory:
        existing = self.get_by_name(user_id, name)
        if existing:
            if base_category and not existing.base_category:
                existing.base_category = base_category
                self.db.commit()
                self.db.refresh(existing)
            return existing

        category = CustomCategory(user_id=user_id, name=name, base_category=base_category)
        self.db.add(category)
        self.db.commit()
        self.db.refresh(category)
        return category


class MerchantRuleRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_by_user(self, user_id: int) -> list[MerchantRule]:
        return (
            self.db.query(MerchantRule)
            .filter(MerchantRule.user_id == user_id)
            .order_by(MerchantRule.merchant_key.asc())
            .all()
        )

    def get_rules_map(self, user_id: int) -> dict[str, str]:
        rules = self.list_by_user(user_id)
        return {rule.merchant_key: rule.category for rule in rules}

    def get_by_merchant(self, user_id: int, merchant_key: str) -> MerchantRule | None:
        return (
            self.db.query(MerchantRule)
            .filter(MerchantRule.user_id == user_id, MerchantRule.merchant_key == merchant_key)
            .first()
        )

    def upsert(self, user_id: int, merchant_key: str, category: str) -> MerchantRule:
        existing = self.get_by_merchant(user_id, merchant_key)
        if existing:
            existing.category = category
            self.db.commit()
            self.db.refresh(existing)
            return existing

        rule = MerchantRule(user_id=user_id, merchant_key=merchant_key, category=category)
        self.db.add(rule)
        self.db.commit()
        self.db.refresh(rule)
        return rule

    def delete(self, rule_id: int, user_id: int) -> bool:
        deleted = (
            self.db.query(MerchantRule)
            .filter(MerchantRule.id == rule_id, MerchantRule.user_id == user_id)
            .delete(synchronize_session=False)
        )
        self.db.commit()
        return deleted > 0

    def apply_rule_to_matching_transactions(
        self,
        user_id: int,
        merchant_key: str,
        category: str,
        exclude_id: int | None = None,
    ) -> int:
        query = self.db.query(Transaction).filter(
            Transaction.user_id == user_id,
            Transaction.description.ilike(f"%{merchant_key}%"),
            Transaction.category != category,
        )
        if exclude_id is not None:
            query = query.filter(Transaction.id != exclude_id)

        updated = query.update({Transaction.category: category}, synchronize_session=False)
        self.db.commit()
        return updated
