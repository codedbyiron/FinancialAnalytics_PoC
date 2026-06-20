import csv
import io

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.constants.categories import TRANSACTION_CATEGORIES
from app.database import get_db
from app.models import User
from app.repositories import CustomCategoryRepository, MerchantRuleRepository, TransactionRepository
from app.schemas import (
    CategoriesResponse,
    CustomCategoryCreate,
    CustomCategoryResponse,
    MerchantRuleResponse,
    TransactionCategoryUpdate,
    TransactionCategoryUpdateResponse,
    TransactionResponse,
)
from app.utils.categories import is_default_category, normalize_category_name, validate_base_category
from app.utils.merchants import extract_merchant_key, normalize_merchant_key
from app.utils.transaction_serializer import serialize_transaction

router = APIRouter(prefix="/transactions", tags=["Transactions"])


def _build_categories_response(user_id: int, db: Session) -> CategoriesResponse:
    custom_repo = CustomCategoryRepository(db)
    txn_repo = TransactionRepository(db)

    custom_rows = custom_repo.list_by_user(user_id)
    custom = [CustomCategoryResponse.model_validate(row) for row in custom_rows]
    custom_names = {row.name for row in custom_rows}

    used_names = set(txn_repo.list_distinct_categories(user_id))
    all_names = list(TRANSACTION_CATEGORIES)
    for name in sorted(custom_names | used_names):
        if name not in TRANSACTION_CATEGORIES and name not in all_names:
            all_names.append(name)

    return CategoriesResponse(default=TRANSACTION_CATEGORIES, custom=custom, all=all_names)


@router.get("/categories", response_model=CategoriesResponse)
def list_categories(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CategoriesResponse:
    return _build_categories_response(current_user.id, db)


@router.post("/categories", response_model=CustomCategoryResponse, status_code=status.HTTP_201_CREATED)
def create_custom_category(
    payload: CustomCategoryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CustomCategoryResponse:
    name = normalize_category_name(payload.name)
    if not name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category name is required")

    if is_default_category(name):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This category already exists as a default")

    try:
        base_category = validate_base_category(
            normalize_category_name(payload.base_category) if payload.base_category else None
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    created = CustomCategoryRepository(db).create(current_user.id, name, base_category)
    return CustomCategoryResponse.model_validate(created)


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


@router.patch("/{transaction_id}", response_model=TransactionCategoryUpdateResponse)
def update_transaction_category(
    transaction_id: int,
    payload: TransactionCategoryUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TransactionCategoryUpdateResponse:
    category = normalize_category_name(payload.category)
    if not category:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category name is required")

    if not is_default_category(category):
        CustomCategoryRepository(db).create(current_user.id, category)

    repo = TransactionRepository(db)
    transaction = repo.get_by_id_for_user(transaction_id, current_user.id)
    if not transaction:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")

    merchant_rule = None
    retroactive_updates = 0
    merchant_key = extract_merchant_key(transaction.description)
    if merchant_key:
        merchant_key = normalize_merchant_key(merchant_key)
        rule_repo = MerchantRuleRepository(db)
        saved_rule = rule_repo.upsert(current_user.id, merchant_key, category)
        retroactive_updates = rule_repo.apply_rule_to_matching_transactions(
            current_user.id,
            merchant_key,
            category,
            exclude_id=transaction.id,
        )
        merchant_rule = MerchantRuleResponse.model_validate(saved_rule)

    updated = repo.update_category(transaction, category)
    return TransactionCategoryUpdateResponse(
        transaction=serialize_transaction(updated),
        merchant_rule=merchant_rule,
        retroactive_updates=retroactive_updates,
    )
