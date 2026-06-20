import json
import logging
import re

from openai import OpenAI
from sqlalchemy.orm import Session

from app.ai.financial_context import build_financial_summary, serialize_transactions, serialize_user_profile
from app.config import get_settings
from app.models import Transaction
from app.repositories import TransactionRepository, UserRepository
from app.utils.bank import extract_counterparty_bank

logger = logging.getLogger(__name__)
settings = get_settings()

SYSTEM_PROMPT = """You are FinAI, a practical personal finance coach for Indian users.

You receive:
1) financial_summary — aggregated totals, categories, merchants, trends
2) relevant_transactions — sample transactions backing your answer

Rules:
- Ground every ₹ amount in the provided data. Never invent transactions.
- Treat LIC, SIP, and mutual fund payments as investments, not wasteful spending.
- Separate fixed costs (Rent, Utilities) from discretionary spend (Food, Shopping, Entertainment, Travel).
- For savings advice, be specific and actionable:
  • Name the top 2-3 categories or merchants to optimize
  • Estimate monthly savings if the user cuts spending by a realistic % (e.g. 15-20% on food delivery)
  • Suggest 2-3 concrete next steps
- Use this response structure when giving advice:
  **Summary** (1-2 sentences)
  **Key findings** (bullet points with ₹ amounts)
  **Recommendations** (actionable bullets)
  **What would help next** (only if important context is missing)
- Format currency as ₹ with Indian grouping (e.g. ₹12,450).
- Keep answers focused and under 250 words unless the user asks for detail.

If the user asks about savings goals, budgeting, or affording something but key context is missing, politely ask for:
- Monthly take-home income (if salary credits aren't visible)
- Target monthly savings amount
- Fixed monthly commitments (rent, EMIs, insurance beyond what's in statements)
- How many months of statements they've uploaded (more history = better trends)
"""

ADVICE_KEYWORDS = (
    "save",
    "saving",
    "savings",
    "reduce",
    "cut",
    "budget",
    "advice",
    "afford",
    "optimize",
    "improve",
    "spend less",
    "money left",
    "where can i",
)


class RAGService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = TransactionRepository(db)

    def retrieve(self, user_id: int, message: str, limit: int = 25) -> list[Transaction]:
        message_lower = message.lower()
        keyword = self._extract_keyword(message_lower)
        category = self._extract_category(message_lower)

        if keyword or category:
            return self.repo.search_for_user(user_id, keyword=keyword, category=category, limit=limit)

        if self._is_advice_query(message_lower):
            return self.repo.list_by_user(user_id, limit=max(limit, 50))

        return self.repo.list_by_user(user_id, limit=limit)

    def _is_advice_query(self, message: str) -> bool:
        return any(keyword in message for keyword in ADVICE_KEYWORDS)

    def _extract_keyword(self, message: str) -> str | None:
        merchants = [
            "amazon",
            "zomato",
            "swiggy",
            "uber",
            "ola",
            "netflix",
            "flipkart",
            "irctc",
            "lic",
            "spotify",
            "makemytrip",
        ]
        for merchant in merchants:
            if merchant in message:
                return merchant
        match = re.search(r"(?:show|find|list).*(?:transactions?|purchases?).*(?:from|at|on)\s+(\w+)", message)
        if match:
            return match.group(1)
        return None

    def _extract_category(self, message: str) -> str | None:
        categories = {
            "food": "Food",
            "travel": "Travel",
            "shopping": "Shopping",
            "rent": "Rent",
            "utilities": "Utilities",
            "healthcare": "Healthcare",
            "investment": "Investment",
            "entertainment": "Entertainment",
            "salary": "Salary",
            "transfer": "Transfer",
        }
        for key, value in categories.items():
            if key in message:
                return value
        return None


class ChatService:
    def __init__(self, db: Session):
        self.db = db
        self.rag = RAGService(db)
        self.repo = TransactionRepository(db)
        self.client = OpenAI(api_key=settings.openai_api_key) if settings.openai_api_key else None

    def chat(self, user_id: int, message: str, history: list[dict]) -> tuple[str, list[Transaction]]:
        user = UserRepository(self.db).get_by_id(user_id)
        all_transactions = self.repo.get_for_dashboard(user_id)
        financial_summary = build_financial_summary(all_transactions)
        user_profile = serialize_user_profile(user) if user else {}

        is_advice = self.rag._is_advice_query(message.lower())
        context_transactions = self.rag.retrieve(user_id, message, limit=50 if is_advice else 25)
        context_payload = serialize_transactions(context_transactions, limit=30 if is_advice else 20)

        if not self.client:
            return self._fallback_reply(message, context_transactions, financial_summary), context_transactions

        context_block = json.dumps(
            {
                "user_profile": user_profile,
                "financial_summary": financial_summary,
                "relevant_transactions": context_payload,
            },
            ensure_ascii=False,
        )

        messages = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"User financial data:\n{context_block}"},
        ]
        for item in history[-8:]:
            if item["role"] in {"user", "assistant"}:
                messages.append({"role": item["role"], "content": item["content"]})
        messages.append({"role": "user", "content": message})

        try:
            response = self.client.chat.completions.create(
                model=settings.openai_model,
                temperature=0.3,
                messages=messages,
            )
            return response.choices[0].message.content.strip(), context_transactions
        except Exception as exc:
            logger.warning("Chat AI failed: %s", exc)
            return self._fallback_reply(message, context_transactions, financial_summary), context_transactions

    def _fallback_reply(self, message: str, transactions: list[Transaction], summary: dict) -> str:
        message_lower = message.lower()

        if self.rag._is_advice_query(message_lower):
            top_cats = summary.get("top_expense_categories", [])[:3]
            if not top_cats:
                return (
                    "Upload at least one bank statement so I can analyze your spending and suggest where to save. "
                    "Sharing your monthly income target and fixed expenses (rent, EMIs) will make advice more accurate."
                )

            cat_lines = [f"• {item['category']}: ₹{item['amount_inr']:,.0f}" for item in top_cats]
            discretionary = summary.get("discretionary_spend_inr", 0)
            return (
                f"**Summary**\n"
                f"You've spent ₹{summary['total_expenses_inr']:,.0f} with net savings of ₹{summary['net_savings_inr']:,.0f} "
                f"({summary['savings_rate_percent']}% savings rate).\n\n"
                f"**Key findings**\n"
                + "\n".join(cat_lines)
                + f"\n• Discretionary spend: ₹{discretionary:,.0f}\n\n"
                f"**Recommendations**\n"
                f"• Focus on your top category first — a 15% reduction there is the fastest win.\n"
                f"• Review recurring UPI payments to merchants you use often.\n"
                f"• Keep investments (LIC/SIP) separate from cuts — those build long-term wealth.\n\n"
                f"**What would help next**\n"
                f"Tell me your monthly savings goal and fixed expenses for a personalized budget."
            )

        if "food" in message_lower:
            food_txns = [t for t in transactions if t.category == "Food" and t.transaction_type == "debit"]
            total = sum(float(t.amount) for t in food_txns)
            return f"You spent ₹{total:,.2f} on food across {len(food_txns)} transactions in the retrieved data."

        if "biggest" in message_lower or "largest" in message_lower:
            debits = [t for t in transactions if t.transaction_type == "debit"]
            if not debits:
                return "No expense transactions found."
            top = max(debits, key=lambda t: float(t.amount))
            return (
                f"Your biggest expense is {top.description} for ₹{float(top.amount):,.2f} "
                f"on {top.transaction_date.date()}."
            )

        if transactions:
            return f"Found {len(transactions)} relevant transactions. Ask about savings, a category, or a merchant for details."

        return (
            "I could not find matching transactions. Upload a bank statement first, then ask about spending or savings. "
            "For better advice, share your monthly income, savings goal, and fixed expenses like rent or EMIs."
        )
