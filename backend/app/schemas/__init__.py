from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class SignupRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=10, max_length=256)
    password: str = Field(min_length=8, max_length=128)


class MessageResponse(BaseModel):
    message: str


class OnboardingStatusResponse(BaseModel):
    profile_complete: bool
    has_statement: bool
    has_transactions: bool
    steps_completed: int
    total_steps: int = 3
    is_complete: bool


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str | None = None
    date_of_birth: date | None = None
    monthly_income: Decimal | None = None
    monthly_savings_goal: Decimal | None = None
    monthly_rent: Decimal | None = None
    monthly_emi: Decimal | None = None
    created_at: datetime


class ProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, max_length=128)
    date_of_birth: date | None = None
    monthly_income: Decimal | None = Field(default=None, ge=0)
    monthly_savings_goal: Decimal | None = Field(default=None, ge=0)
    monthly_rent: Decimal | None = Field(default=None, ge=0)
    monthly_emi: Decimal | None = Field(default=None, ge=0)

    @field_validator("date_of_birth")
    @classmethod
    def validate_date_of_birth(cls, value: date | None) -> date | None:
        if value is not None and value > date.today():
            raise ValueError("Date of birth cannot be in the future")
        return value


class TransactionCategoryUpdate(BaseModel):
    category: str = Field(min_length=1, max_length=64)


class CustomCategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=64)
    base_category: str | None = Field(default=None, max_length=64)


class CustomCategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    name: str
    base_category: str | None = None


class CategoriesResponse(BaseModel):
    default: list[str]
    custom: list[CustomCategoryResponse]
    all: list[str]


class MerchantRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    merchant_key: str
    category: str
    created_at: datetime
    updated_at: datetime


class StatementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    file_name: str
    file_type: str
    uploaded_at: datetime
    status: str
    transaction_count: int = 0
    learned_category_count: int = 0
    bank_name: str | None = None
    download_url: str | None = None


class TransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    statement_id: int | None
    transaction_date: datetime
    description: str
    amount: Decimal
    transaction_type: str
    balance: Decimal | None
    category: str
    created_at: datetime
    bank_name: str | None = None
    counterparty_bank: str | None = None


class TransactionCategoryUpdateResponse(BaseModel):
    transaction: TransactionResponse
    merchant_rule: MerchantRuleResponse | None = None
    retroactive_updates: int = 0


class DashboardOverview(BaseModel):
    total_income: Decimal
    total_expenses: Decimal
    savings: Decimal
    current_month_spend: Decimal


class MonthlySpendPoint(BaseModel):
    month: str
    amount: Decimal


class CategorySpendPoint(BaseModel):
    category: str
    amount: Decimal


class IncomeExpensePoint(BaseModel):
    month: str
    income: Decimal
    expense: Decimal


class DashboardResponse(BaseModel):
    overview: DashboardOverview
    monthly_spend_trend: list[MonthlySpendPoint]
    category_wise_spend: list[CategorySpendPoint]
    income_vs_expense: list[IncomeExpensePoint]


class InsightsRequest(BaseModel):
    month: int | None = None
    year: int | None = None


class InsightsResponse(BaseModel):
    spending_summary: str
    top_expense_categories: list[str]
    savings_suggestions: list[str]
    unusual_spending: list[str]


class ChatMessage(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: list[ChatMessage] = []


class ChatResponse(BaseModel):
    reply: str
    referenced_transactions: list[TransactionResponse] = []


class HealthResponse(BaseModel):
    status: str
    version: str
    environment: str
