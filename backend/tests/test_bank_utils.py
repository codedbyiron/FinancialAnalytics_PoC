from app.utils.bank import detect_bank_name, extract_counterparty_bank


def test_detect_indusind_bank_from_ifsc_code():
    text = "Statement Period: 10 Jun 2026\nBranch IFSC Code: INDB0001410"
    assert detect_bank_name(text) == "IndusInd Bank"


def test_detect_indusind_bank_from_statement_text():
    text = "Account Statement\nROHIT AHUJA\nRegistered office : INDUSIND BANK LTD"
    assert detect_bank_name(text) == "IndusInd Bank"


def test_extract_counterparty_bank_from_upi_description():
    description = "UPI/103458990494/DR/SP OT/HDFC/y.bdsi@hdfcbank S5957245"
    assert extract_counterparty_bank(description) == "HDFC Bank"
