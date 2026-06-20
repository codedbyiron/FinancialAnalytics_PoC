import csv
import io

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.constants.categories import TRANSACTION_CATEGORIES
from app.database import get_db
from app.models import User
from app.repositories import TransactionRepository
from app.schemas import TransactionCategoryUpdate, TransactionResponse
from app.utils.transaction_serializer import serialize_transaction

router = APIRouter(prefix="/transactions", tags=["Transactions"])


@router.get("/categories", response_model=list[str])
def list_categories() -> list[str]:
    return TRANSACTION_CATEGORIES


@router.get("/export")
def export_transactions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    repo = TransactionRepository(db)
    transactions = repo.list_by_user(current_user.id, limit=500)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date", "Description", "Amount", "Type", "Category", "Bank", "Balance"])
    for transaction in transactions:
        bank_name = transaction.statement.bank_name if transaction.statement else None
        writer.writerow(
            [
                transaction.transaction_date.date().isoformat(),
                transaction.description,
                f"{transaction.amount:.2f}",
                transaction.transaction_type,
                transaction.category,
                bank_name or "",
                f"{transaction.balance:.2f}" if transaction.balance is not None else "",
            ]
        )

    filename = f"transactions-{current_user.id}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("", response_model=list[TransactionResponse])
def list_transactions(
    keyword: str | None = Query(default=None),
    category: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[TransactionResponse]:
    repo = TransactionRepository(db)
    if keyword or category:
        transactions = repo.search_for_user(current_user.id, keyword=keyword, category=category, limit=limit)
    else:
        transactions = repo.list_by_user(current_user.id, limit=limit)
    return [serialize_transaction(transaction) for transaction in transactions]


@router.patch("/{transaction_id}", response_model=TransactionResponse)
def update_transaction_category(
    transaction_id: int,
    payload: TransactionCategoryUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TransactionResponse:
    if payload.category not in TRANSACTION_CATEGORIES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid category. Choose one of: {', '.join(TRANSACTION_CATEGORIES)}",
        )

    repo = TransactionRepository(db)
    transaction = repo.get_by_id_for_user(transaction_id, current_user.id)
    if not transaction:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")

    updated = repo.update_category(transaction, payload.category)
    return serialize_transaction(updated)
