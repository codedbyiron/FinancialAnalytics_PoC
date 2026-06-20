from app.ai.categorizer import CategorizationService
from app.utils.merchants import extract_merchant_key, normalize_merchant_key


def test_extract_merchant_key_from_known_tokens():
    assert extract_merchant_key("UPI-DR-SWIGGY-123456") == "SWIGGY"
    assert extract_merchant_key("Payment to ZOMATO INDIA") == "ZOMATO"
    assert extract_merchant_key("AMAZON PAY INDIA") == "AMAZON"


def test_extract_merchant_key_from_upi_description():
    assert extract_merchant_key("UPI/DR/9876543210/SWIGGY/FOOD") == "SWIGGY"


def test_user_merchant_rule_overrides_global_rule():
    service = CategorizationService()
    user_rules = {"SWIGGY": "Entertainment"}

    assert service.categorize("UPI-SWIGGY ORDER", user_rules=user_rules) == "Entertainment"
    assert service.categorize("UPI-SWIGGY ORDER") == "Food"


def test_user_merchant_rule_applies_to_partial_match():
    service = CategorizationService()
    user_rules = {normalize_merchant_key("BIG BASKET"): "Food"}

    assert service.categorize("UPI/DR/BIG BASKET GROCERY", user_rules=user_rules) == "Food"
