from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database import get_db
from app.models import User
from app.repositories import StatementRepository, TransactionRepository
from app.schemas import OnboardingStatusResponse

router = APIRouter(prefix="/onboarding", tags=["Onboarding"])


def _is_profile_complete(user: User) -> bool:
    return bool(user.full_name and user.monthly_income is not None)


@router.get("/status", response_model=OnboardingStatusResponse)
def onboarding_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OnboardingStatusResponse:
    statements = StatementRepository(db).list_by_user(current_user.id)
    transactions = TransactionRepository(db).list_by_user(current_user.id, limit=1)

    profile_complete = _is_profile_complete(current_user)
    has_statement = len(statements) > 0
    has_transactions = len(transactions) > 0

    steps = [profile_complete, has_statement, has_transactions]
    steps_completed = sum(1 for step in steps if step)

    return OnboardingStatusResponse(
        profile_complete=profile_complete,
        has_statement=has_statement,
        has_transactions=has_transactions,
        steps_completed=steps_completed,
        total_steps=3,
        is_complete=all(steps),
    )
