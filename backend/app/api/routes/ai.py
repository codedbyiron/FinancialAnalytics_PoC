import time

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.ai.chat import ChatService
from app.ai.insights import InsightsService
from app.api.deps import get_current_user
from app.database import get_db
from app.models import User
from app.repositories import TransactionRepository
from app.schemas import ChatRequest, ChatResponse, InsightsRequest, InsightsResponse
from app.utils.transaction_serializer import serialize_transaction

router = APIRouter(prefix="/ai", tags=["AI"])

INSIGHTS_CACHE_TTL_SECONDS = 600
_insights_cache: dict[str, tuple[float, dict]] = {}


def _insights_cache_key(user_id: int, transaction_count: int, month: int | None, year: int | None) -> str:
    return f"{user_id}:{transaction_count}:{month}:{year}"


@router.post("/insights", response_model=InsightsResponse)
def generate_insights(
    payload: InsightsRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InsightsResponse:
    transactions = TransactionRepository(db).get_for_dashboard(current_user.id)
    cache_key = _insights_cache_key(current_user.id, len(transactions), payload.month, payload.year)
    now = time.time()

    cached = _insights_cache.get(cache_key)
    if cached and now - cached[0] < INSIGHTS_CACHE_TTL_SECONDS:
        return InsightsResponse(**cached[1])

    result = InsightsService().generate(transactions, payload.month, payload.year)
    _insights_cache[cache_key] = (now, result)
    return InsightsResponse(**result)


@router.post("/chat", response_model=ChatResponse)
def chat(
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ChatResponse:
    history = [{"role": msg.role, "content": msg.content} for msg in payload.history]
    reply, referenced = ChatService(db).chat(current_user.id, payload.message, history)
    return ChatResponse(
        reply=reply,
        referenced_transactions=[serialize_transaction(txn) for txn in referenced],
    )
