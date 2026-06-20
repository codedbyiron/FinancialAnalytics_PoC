import json
import logging
from collections import defaultdict
from datetime import datetime

from openai import OpenAI

from app.config import get_settings
from app.models import Transaction

logger = logging.getLogger(__name__)
settings = get_settings()


class InsightsService:
    def __init__(self):
        self.client = OpenAI(api_key=settings.openai_api_key) if settings.openai_api_key else None

    def generate(self, transactions: list[Transaction], month: int | None, year: int | None) -> dict:
        now = datetime.now()
        target_month = month or now.month
        target_year = year or now.year

        current = [t for t in transactions if t.transaction_date.month == target_month and t.transaction_date.year == target_year]
        prev_month = target_month - 1 if target_month > 1 else 12
        prev_year = target_year if target_month > 1 else target_year - 1
        previous = [t for t in transactions if t.transaction_date.month == prev_month and t.transaction_date.year == prev_year]

        current_expenses = self._expense_by_category(current)
        previous_expenses = self._expense_by_category(previous)

        if self.client:
            return self._ai_insights(current_expenses, previous_expenses, target_month, target_year)

        return self._rule_based_insights(current_expenses, previous_expenses, target_month, target_year)

    def _expense_by_category(self, transactions: list[Transaction]) -> dict[str, float]:
        totals: dict[str, float] = defaultdict(float)
        for txn in transactions:
            if txn.transaction_type == "debit":
                totals[txn.category] += float(txn.amount)
        return dict(totals)

    def _rule_based_insights(
        self,
        current: dict[str, float],
        previous: dict[str, float],
        month: int,
        year: int,
    ) -> dict:
        top_categories = sorted(current.items(), key=lambda x: x[1], reverse=True)[:3]
        unusual: list[str] = []
        suggestions: list[str] = []

        for category, amount in current.items():
            prev_amount = previous.get(category, 0)
            if prev_amount > 0:
                change = ((amount - prev_amount) / prev_amount) * 100
                if change >= 20:
                    unusual.append(f"{category} spending increased {change:.0f}% compared to last month.")
                    if category == "Food":
                        savings = amount * 0.2
                        suggestions.append(f"Reducing food delivery by 20% could save ₹{savings:,.0f} monthly.")

        if not suggestions and current:
            highest = max(current.items(), key=lambda x: x[1])
            suggestions.append(f"Review spending in {highest[0]} to identify savings opportunities.")

        summary_parts = [f"You spent ₹{amount:,.0f} on {cat} in {month}/{year}." for cat, amount in top_categories]
        spending_summary = " ".join(summary_parts) if summary_parts else "No expenses recorded for this period."

        return {
            "spending_summary": spending_summary,
            "top_expense_categories": [f"{cat}: ₹{amount:,.0f}" for cat, amount in top_categories],
            "savings_suggestions": suggestions or ["Maintain current spending habits to preserve savings."],
            "unusual_spending": unusual or ["No unusual spending patterns detected."],
        }

    def _ai_insights(
        self,
        current: dict[str, float],
        previous: dict[str, float],
        month: int,
        year: int,
    ) -> dict:
        prompt = {
            "month": month,
            "year": year,
            "current_expenses_by_category": current,
            "previous_expenses_by_category": previous,
        }
        try:
            response = self.client.chat.completions.create(
                model=settings.openai_model,
                temperature=0.3,
                response_format={"type": "json_object"},
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are a financial advisor. Return JSON with keys: "
                            "spending_summary (string), top_expense_categories (array of strings), "
                            "savings_suggestions (array of strings), unusual_spending (array of strings). "
                            "Use INR currency formatting."
                        ),
                    },
                    {"role": "user", "content": json.dumps(prompt)},
                ],
            )
            return json.loads(response.choices[0].message.content)
        except Exception as exc:
            logger.warning("AI insights failed, using fallback: %s", exc)
            return self._rule_based_insights(current, previous, month, year)
