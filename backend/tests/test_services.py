from app.ai.categorizer import CategorizationService
from app.services.duplicate_service import DuplicateDetectionService


def test_merchant_rule_categorization():
    service = CategorizationService()
    assert service.categorize("UPI-ZOMATO") == "Food"
    assert service.categorize("UBER TRIP") == "Travel"
    assert service.categorize("AMAZON PAY") == "Shopping"


def test_lic_categorized_as_investment():
    service = CategorizationService()
    assert service.categorize("UPI/DR/LIC OF INDIA PREMIUM") == "Investment"
    assert service.categorize("NEFT-LICOFINDIA POLICY PAYMENT") == "Investment"
    assert service.categorize("LIFE INSURANCE CORP LTD") == "Investment"
    assert service.categorize("PUBLIC TRANSPORT FARE") != "Investment"


def test_duplicate_detection():
    service = DuplicateDetectionService()

    class Txn:
        def __init__(self, description):
            self.description = description

    candidates = [Txn("UPI-ZOMATO FOOD"), Txn("NETFLIX SUBSCRIPTION")]
    assert service.is_duplicate("UPI ZOMATO FOOD", candidates, lambda t: t.description)
    assert not service.is_duplicate("SWIGGY ORDER", candidates, lambda t: t.description)
