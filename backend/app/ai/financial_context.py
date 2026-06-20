from collections import defaultdict
from datetime import datetime

from app.models import Transaction
from app.utils.bank import extract_counterparty_bank


def _merchant_from_description(description: str) -> str | None:
    upper = description.upper()
    for merchant in ("ZOMATO", "SWIGGY", "AMAZON", "FLIPKART", "UBER", "OLA", "NETFLIX", "SPOTIFY", "IRCTC", "LIC"):
        if merchant in upper:
            return merchant.title()
    if "/DR/" in upper or "/CR/" in upper:
        parts = description.split("/")
        if len(parts) >= 4:
            candidate = parts[3].strip()
            if candidate and len(candidate) <= 32:
                return candidate[:32]
    return None


def build_financial_summary(transactions: list[Transaction]) -> dict:
    now = datetime.now()
    total_income = 0.0
    total_expenses = 0.0
    current_month_expenses = 0.0
    category_expenses: dict[str, float] = defaultdict(float)
    monthly_expenses: dict[str, float] = defaultdict(float)
    merchant_expenses: dict[str, float] = defaultdict(float)
    investment_total = 0.0

    for txn in transactions:
        amount = float(txn.amount)
        month_key = txn.transaction_date.strftime("%Y-%m")

        if txn.transaction_type == "credit":
            total_income += amount
        else:
            total_expenses += amount
            category_expenses[txn.category] += amount
            monthly_expenses[month_key] += amount

            if txn.transaction_date.month == now.month and txn.transaction_date.year == now.year:
                current_month_expenses += amount

            if txn.category == "Investment":
                investment_total += amount

            merchant = _merchant_from_description(txn.description)
            if merchant:
                merchant_expenses[merchant] += amount

    savings = total_income - total_expenses
    savings_rate = round((savings / total_income) * 100, 1) if total_income > 0 else 0.0

    top_categories = sorted(category_expenses.items(), key=lambda item: item[1], reverse=True)[:6]
    top_merchants = sorted(merchant_expenses.items(), key=lambda item: item[1], reverse=True)[:8]
    monthly_trend = sorted(monthly_expenses.items())[-6:]

    discretionary_categories = {"Food", "Shopping", "Entertainment", "Travel"}
    discretionary_total = sum(amount for cat, amount in category_expenses.items() if cat in discretionary_categories)

    return {
        "transaction_count": len(transactions),
        "statement_months_covered": len(monthly_expenses),
        "total_income_inr": round(total_income, 2),
        "total_expenses_inr": round(total_expenses, 2),
        "net_savings_inr": round(savings, 2),
        "savings_rate_percent": savings_rate,
        "current_month_expenses_inr": round(current_month_expenses, 2),
        "investment_total_inr": round(investment_total, 2),
        "discretionary_spend_inr": round(discretionary_total, 2),
        "top_expense_categories": [
            {"category": category, "amount_inr": round(amount, 2)} for category, amount in top_categories
        ],
        "top_merchants": [{"merchant": merchant, "amount_inr": round(amount, 2)} for merchant, amount in top_merchants],
        "monthly_expense_trend": [
            {"month": month, "amount_inr": round(amount, 2)} for month, amount in monthly_trend
        ],
    }


def serialize_user_profile(user) -> dict:
    return {
        "full_name": user.full_name,
        "date_of_birth": user.date_of_birth.isoformat() if user.date_of_birth else None,
        "monthly_income_inr": float(user.monthly_income) if user.monthly_income is not None else None,
        "monthly_savings_goal_inr": float(user.monthly_savings_goal) if user.monthly_savings_goal is not None else None,
        "monthly_rent_inr": float(user.monthly_rent) if user.monthly_rent is not None else None,
        "monthly_emi_inr": float(user.monthly_emi) if user.monthly_emi is not None else None,
    }


def serialize_transactions(transactions: list[Transaction], limit: int = 25) -> list[dict]:
    payload = []
    for txn in transactions[:limit]:
        payload.append(
            {
                "date": txn.transaction_date.strftime("%Y-%m-%d"),
                "description": txn.description,
                "amount_inr": float(txn.amount),
                "type": txn.transaction_type,
                "category": txn.category,
                "bank_name": txn.statement.bank_name if txn.statement else None,
                "counterparty_bank": extract_counterparty_bank(txn.description),
                "merchant": _merchant_from_description(txn.description),
            }
        )
    return payload
