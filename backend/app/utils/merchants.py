import re

KNOWN_MERCHANT_TOKENS = (
    "MAKEMYTRIP",
    "LICOFINDIA",
    "LIFE INSURANCE CORP",
    "FLIPKART",
    "SWIGGY",
    "ZOMATO",
    "SPOTIFY",
    "NETFLIX",
    "AMAZON",
    "IRCTC",
    "UBER",
    "OLA",
    "LIC",
)

UPI_MERCHANT_PATTERN = re.compile(
    r"UPI[-/](?:DR|CR)?/?(?:\d+/)?([A-Z0-9][A-Z0-9\s&.-]{1,30}?)(?:/|@|-|$)",
    re.IGNORECASE,
)


def normalize_merchant_key(name: str) -> str:
    return " ".join(name.strip().upper().split())


def merchant_display_name(merchant_key: str) -> str:
    normalized = normalize_merchant_key(merchant_key)
    if not normalized:
        return ""
    return normalized.title()


def description_matches_merchant(description: str, merchant_key: str) -> bool:
    normalized_key = normalize_merchant_key(merchant_key)
    if not normalized_key:
        return False
    return normalized_key in description.upper()


def match_user_merchant_rule(description: str, user_rules: dict[str, str]) -> str | None:
    upper = description.upper()
    for merchant_key, category in sorted(user_rules.items(), key=lambda item: len(item[0]), reverse=True):
        if merchant_key in upper:
            return category
    return None


def extract_merchant_key(description: str) -> str | None:
    upper = description.upper()

    for merchant in sorted(KNOWN_MERCHANT_TOKENS, key=len, reverse=True):
        if merchant in upper:
            return normalize_merchant_key(merchant)

    match = UPI_MERCHANT_PATTERN.search(description)
    if match:
        candidate = normalize_merchant_key(match.group(1))
        if _is_valid_merchant_candidate(candidate):
            return candidate

    if "/DR/" in upper or "/CR/" in upper:
        parts = [part.strip() for part in description.split("/") if part.strip()]
        for part in reversed(parts):
            candidate = normalize_merchant_key(part)
            if _is_valid_merchant_candidate(candidate):
                return candidate

    hyphen_parts = [part.strip() for part in description.split("-") if part.strip()]
    for part in hyphen_parts:
        candidate = normalize_merchant_key(part)
        if _is_valid_merchant_candidate(candidate) and candidate not in {"UPI", "DR", "CR", "NEFT", "IMPS", "RTGS"}:
            return candidate

    return None


def _is_valid_merchant_candidate(candidate: str) -> bool:
    if not candidate or len(candidate) < 2 or len(candidate) > 32:
        return False
    if candidate.isdigit():
        return False
    if candidate in {"UPI", "DR", "CR", "NEFT", "IMPS", "RTGS", "PAYMENT", "PAY", "INDIA", "LTD", "LIMITED"}:
        return False
    return True
