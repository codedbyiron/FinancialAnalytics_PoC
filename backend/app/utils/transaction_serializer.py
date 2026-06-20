from app.models import Transaction
from app.schemas import TransactionResponse
from app.utils.bank import extract_counterparty_bank


def serialize_transaction(transaction: Transaction) -> TransactionResponse:
    bank_name = transaction.statement.bank_name if transaction.statement else None
    return TransactionResponse(
        id=transaction.id,
        statement_id=transaction.statement_id,
        transaction_date=transaction.transaction_date,
        description=transaction.description,
        amount=transaction.amount,
        transaction_type=transaction.transaction_type,
        balance=transaction.balance,
        category=transaction.category,
        created_at=transaction.created_at,
        bank_name=bank_name,
        counterparty_bank=extract_counterparty_bank(transaction.description),
    )
