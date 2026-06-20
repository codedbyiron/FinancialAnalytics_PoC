from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database import get_db
from app.models import User
from app.repositories import MerchantRuleRepository
from app.schemas import MerchantRuleResponse

router = APIRouter(prefix="/merchant-rules", tags=["Merchant Rules"])


@router.get("", response_model=list[MerchantRuleResponse])
def list_merchant_rules(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MerchantRuleResponse]:
    rules = MerchantRuleRepository(db).list_by_user(current_user.id)
    return [MerchantRuleResponse.model_validate(rule) for rule in rules]


@router.delete("/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_merchant_rule(
    rule_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    deleted = MerchantRuleRepository(db).delete(rule_id, current_user.id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Merchant rule not found")
