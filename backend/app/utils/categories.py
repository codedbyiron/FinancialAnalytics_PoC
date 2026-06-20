from app.constants.categories import TRANSACTION_CATEGORIES


def normalize_category_name(name: str) -> str:
    return " ".join(name.strip().split())


def is_default_category(name: str) -> bool:
    return normalize_category_name(name) in TRANSACTION_CATEGORIES


def validate_base_category(base_category: str | None) -> str | None:
    if base_category is None:
        return None
    normalized = normalize_category_name(base_category)
    if normalized not in TRANSACTION_CATEGORIES:
        raise ValueError(f"Base category must be one of: {', '.join(TRANSACTION_CATEGORIES)}")
    return normalized
