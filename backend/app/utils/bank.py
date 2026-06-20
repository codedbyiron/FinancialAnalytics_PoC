import re

BANK_NAME_PATTERNS: list[tuple[str, str]] = [
    (r"indusind\s+bank", "IndusInd Bank"),
    (r"indus\s+grande", "IndusInd Bank"),
    (r"indie\s+mobile\s+application", "IndusInd Bank"),
    (r"hdfc\s+bank", "HDFC Bank"),
    (r"icici\s+bank", "ICICI Bank"),
    (r"state\s+bank\s+of\s+india", "State Bank of India"),
    (r"\bsbi\b", "State Bank of India"),
    (r"axis\s+bank", "Axis Bank"),
    (r"kotak\s+mahindra", "Kotak Mahindra Bank"),
    (r"punjab\s+national\s+bank", "Punjab National Bank"),
    (r"\bpnb\b", "Punjab National Bank"),
    (r"bank\s+of\s+baroda", "Bank of Baroda"),
    (r"union\s+bank", "Union Bank of India"),
    (r"yes\s+bank", "Yes Bank"),
    (r"idfc\s+first", "IDFC First Bank"),
    (r"canara\s+bank", "Canara Bank"),
    (r"indian\s+bank", "Indian Bank"),
    (r"central\s+bank", "Central Bank of India"),
]

IFSC_BANK_MAP: dict[str, str] = {
    "HDFC": "HDFC Bank",
    "ICIC": "ICICI Bank",
    "SBIN": "SBI",
    "YESB": "Yes Bank",
    "UTIB": "Axis Bank",
    "BARB": "Bank of Baroda",
    "UBIN": "Union Bank",
    "PUNB": "PNB",
    "INDB": "IndusInd Bank",
    "KKBK": "Kotak Mahindra Bank",
    "IDFB": "IDFC First Bank",
    "CNRB": "Canara Bank",
    "IDIB": "Indian Bank",
    "CBIN": "Central Bank",
    "BKID": "Bank of India",
    "IOBA": "Indian Overseas Bank",
    "FDRL": "Federal Bank",
    "RATN": "RBL Bank",
}


def detect_bank_name(text: str) -> str | None:
    lowered = text.lower()

    ifsc_match = re.search(r"ifsc(?:\s*code)?[:\s]+([a-z]{4})\d{7}", lowered)
    if ifsc_match:
        bank = IFSC_BANK_MAP.get(ifsc_match.group(1).upper())
        if bank:
            return bank

    for pattern, name in BANK_NAME_PATTERNS:
        if re.search(pattern, lowered):
            return name
    return None


def extract_counterparty_bank(description: str) -> str | None:
    match = re.search(r"/([A-Z]{4})/", description.upper())
    if not match:
        return None
    code = match.group(1)
    return IFSC_BANK_MAP.get(code, code)
