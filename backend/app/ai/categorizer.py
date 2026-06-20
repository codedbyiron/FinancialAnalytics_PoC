import json
import logging
import re

from openai import OpenAI

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

from app.constants.categories import TRANSACTION_CATEGORIES as CATEGORIES

MERCHANT_RULES: dict[str, str] = {
    "ZOMATO": "Food",
    "SWIGGY": "Food",
    "UBER": "Travel",
    "OLA": "Travel",
    "IRCTC": "Travel",
    "MAKEMYTRIP": "Travel",
    "AMAZON": "Shopping",
    "FLIPKART": "Shopping",
    "NETFLIX": "Entertainment",
    "SPOTIFY": "Entertainment",
    "RENT": "Rent",
    "SALARY": "Salary",
    "NEFT": "Transfer",
    "IMPS": "Transfer",
    "UPI": "Transfer",
    "LICOFINDIA": "Investment",
    "LIFE INSURANCE CORP": "Investment",
}

INVESTMENT_PATTERNS = [
    re.compile(r"\bLIC\b"),
    re.compile(r"LIC\s+OF\s+INDIA", re.I),
    re.compile(r"LICOFINDIA", re.I),
    re.compile(r"LIFE\s+INSURANCE\s+CORP", re.I),
]


class CategorizationService:
    def __init__(self):
        self.client = OpenAI(api_key=settings.openai_api_key) if settings.openai_api_key else None

    def categorize(self, description: str, user_rules: dict[str, str] | None = None) -> str:
        upper_desc = description.upper()
        if user_rules:
            for merchant_key, category in sorted(user_rules.items(), key=lambda item: len(item[0]), reverse=True):
                if merchant_key in upper_desc:
                    return category

        if self._is_investment(upper_desc):
            return "Investment"

        for merchant, category in MERCHANT_RULES.items():
            if merchant in upper_desc:
                return category

        if not self.client:
            return self._fallback_category(upper_desc)

        try:
            response = self.client.chat.completions.create(
                model=settings.openai_model,
                temperature=0,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "Classify bank transaction descriptions into one category: "
                            + ", ".join(CATEGORIES)
                            + ". Treat LIC (Life Insurance Corporation of India) premiums and payments as Investment. "
                            "Return only the category name."
                        ),
                    },
                    {"role": "user", "content": description},
                ],
            )
            category = response.choices[0].message.content.strip()
            return category if category in CATEGORIES else "Miscellaneous"
        except Exception as exc:
            logger.warning("OpenAI categorization failed: %s", exc)
            return self._fallback_category(upper_desc)

    def _fallback_category(self, description: str) -> str:
        keyword_map = {
            "FOOD": "Food",
            "RESTAURANT": "Food",
            "CAFE": "Food",
            "TRAVEL": "Travel",
            "FLIGHT": "Travel",
            "HOTEL": "Travel",
            "SHOP": "Shopping",
            "MALL": "Shopping",
            "RENT": "Rent",
            "ELECTRIC": "Utilities",
            "WATER": "Utilities",
            "GAS": "Utilities",
            "HOSPITAL": "Healthcare",
            "PHARMACY": "Healthcare",
            "MUTUAL": "Investment",
            "SIP": "Investment",
            "MOVIE": "Entertainment",
            "GAME": "Entertainment",
            "SALARY": "Salary",
            "PAYROLL": "Salary",
        }
        for keyword, category in keyword_map.items():
            if keyword in description:
                return category
        return "Miscellaneous"

    def _is_investment(self, description: str) -> bool:
        return any(pattern.search(description) for pattern in INVESTMENT_PATTERNS)
