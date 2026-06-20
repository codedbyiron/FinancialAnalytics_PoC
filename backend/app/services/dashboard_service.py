from collections import defaultdict
from datetime import datetime
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models import Transaction
from app.repositories import TransactionRepository
from app.schemas import (
    CategorySpendPoint,
    DashboardOverview,
    DashboardResponse,
    IncomeExpensePoint,
    MonthlySpendPoint,
)


class DashboardService:
    def __init__(self, db: Session):
        self.repo = TransactionRepository(db)

    def get_dashboard(self, user_id: int) -> DashboardResponse:
        transactions = self.repo.get_for_dashboard(user_id)
        now = datetime.now()

        total_income = Decimal("0")
        total_expenses = Decimal("0")
        current_month_spend = Decimal("0")

        monthly_expenses: dict[str, Decimal] = defaultdict(lambda: Decimal("0"))
        monthly_income: dict[str, Decimal] = defaultdict(lambda: Decimal("0"))
        category_totals: dict[str, Decimal] = defaultdict(lambda: Decimal("0"))

        for txn in transactions:
            amount = Decimal(str(txn.amount))
            month_key = txn.transaction_date.strftime("%Y-%m")

            if txn.transaction_type == "credit":
                total_income += amount
                monthly_income[month_key] += amount
            else:
                total_expenses += amount
                monthly_expenses[month_key] += amount
                category_totals[txn.category] += amount
                if txn.transaction_date.month == now.month and txn.transaction_date.year == now.year:
                    current_month_spend += amount

        savings = total_income - total_expenses

        months = sorted(set(list(monthly_expenses.keys()) + list(monthly_income.keys())))
        monthly_trend = [
            MonthlySpendPoint(month=month, amount=monthly_expenses.get(month, Decimal("0"))) for month in months
        ]
        income_vs_expense = [
            IncomeExpensePoint(
                month=month,
                income=monthly_income.get(month, Decimal("0")),
                expense=monthly_expenses.get(month, Decimal("0")),
            )
            for month in months
        ]
        category_wise = [
            CategorySpendPoint(category=category, amount=amount)
            for category, amount in sorted(category_totals.items(), key=lambda x: x[1], reverse=True)
        ]

        return DashboardResponse(
            overview=DashboardOverview(
                total_income=total_income,
                total_expenses=total_expenses,
                savings=savings,
                current_month_spend=current_month_spend,
            ),
            monthly_spend_trend=monthly_trend,
            category_wise_spend=category_wise,
            income_vs_expense=income_vs_expense,
        )
