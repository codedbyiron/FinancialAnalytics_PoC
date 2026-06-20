from datetime import datetime

from app.ai.financial_context import build_financial_summary
from app.ai.chat import ChatService, RAGService
from app.models import Transaction


def _txn(description: str, amount: float, category: str, txn_type: str = "debit", month: int = 6) -> Transaction:
    return Transaction(
        id=1,
        user_id=1,
        statement_id=1,
        transaction_date=datetime(2026, month, 10),
        description=description,
        amount=amount,
        transaction_type=txn_type,
        category=category,
    )


def test_build_financial_summary_totals():
    transactions = [
        _txn("SALARY CREDIT", 100000, "Salary", "credit"),
        _txn("UPI-ZOMATO", 3000, "Food"),
        _txn("UPI-SWIGGY", 2000, "Food"),
        _txn("LIC PREMIUM", 5000, "Investment"),
        _txn("AMAZON PAY", 4000, "Shopping"),
    ]

    summary = build_financial_summary(transactions)

    assert summary["total_income_inr"] == 100000
    assert summary["total_expenses_inr"] == 14000
    assert summary["net_savings_inr"] == 86000
    assert summary["investment_total_inr"] == 5000
    assert summary["top_expense_categories"][0]["category"] == "Food"


def test_rag_detects_advice_queries():
    rag = RAGService(db=None)  # type: ignore[arg-type]
    assert rag._is_advice_query("how can i save more money")
    assert rag._is_advice_query("give me budget advice")
    assert not rag._is_advice_query("show amazon transactions")


def test_fallback_savings_advice_uses_summary():
    service = ChatService(db=None)  # type: ignore[arg-type]
    summary = {
        "total_expenses_inr": 50000,
        "net_savings_inr": 10000,
        "savings_rate_percent": 16.7,
        "discretionary_spend_inr": 12000,
        "top_expense_categories": [
            {"category": "Food", "amount_inr": 8000},
            {"category": "Shopping", "amount_inr": 5000},
        ],
    }

    reply = service._fallback_reply("how can i save more?", [], summary)

    assert "Food" in reply
    assert "₹" in reply
    assert "savings goal" in reply.lower()
