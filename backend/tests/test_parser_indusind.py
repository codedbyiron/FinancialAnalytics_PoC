import pandas as pd

from app.services.parser_service import (
    StatementParserService,
    _detect_txn_type,
    _extract_trailing_amounts,
    _parse_amount_token,
)


def test_indusind_upi_withdrawal_line():
    service = StatementParserService()
    line = "14 Jul 2025 UPI/519546779547/DR/UR S57560320 1.0 0.00 0.00"
    parsed = service._parse_pdf_line(line)

    assert parsed is not None
    assert parsed.type == "debit"
    assert parsed.amount == 1.0


def test_indusind_upi_deposit_line():
    service = StatementParserService()
    line = "31 Jul 2025 UPI/108971893382/CR/UR S80740915 0.00 2.0 2.00"
    parsed = service._parse_pdf_line(line)

    assert parsed is not None
    assert parsed.type == "credit"
    assert parsed.amount == 2.0


def test_indusind_neft_two_amount_line_is_debit():
    service = StatementParserService()
    line = "06-May-2021 Transfer/Customer Induced NEFT Debit / INDBN0605153267 200,000.00 138,573.80"
    parsed = service._parse_pdf_line(line)

    assert parsed is not None
    assert parsed.type == "debit"
    assert parsed.amount == 200000.0


def test_indusind_table_columns():
    df = pd.DataFrame(
        [
            {
                "Date": "14 Jul 2025",
                "Particulars": "UPI/519546779547/DR/UR",
                "Chq No/Ref No": "S57560320",
                "Withdrawal": "1.0",
                "Deposit": "0.00",
                "Balance": "0.00",
            },
            {
                "Date": "31 Jul 2025",
                "Particulars": "UPI/108971893382/CR/UR",
                "Chq No/Ref No": "S80740915",
                "Withdrawal": "0.00",
                "Deposit": "2.0",
                "Balance": "2.00",
            },
        ]
    )

    transactions = StatementParserService()._parse_dataframe(df)

    assert len(transactions) == 2
    assert transactions[0].type == "debit"
    assert transactions[0].amount == 1.0
    assert transactions[1].type == "credit"
    assert transactions[1].amount == 2.0


def test_trailing_amounts_ignore_reference_tokens():
    assert _extract_trailing_amounts("UPI/519546779547/DR/UR S57560320 1.0 0.00 0.00") == [1.0, 0.0, 0.0]
    assert _parse_amount_token("S57560320") is None


def test_user_upi_multiline_transaction():
    service = StatementParserService()
    pdf = type("PDF", (), {"pages": []})()

    class FakePage:
        def extract_text(self):
            return """10 Jun 2026 UPI/103458990494/DR/SP
OT/HDFC/y.bdsi@hdfcbank

S5957245 139.00 0.00 1005178.32"""

    pdf.pages = [FakePage()]
    transactions = service._parse_pdf_multiline_text(pdf)

    assert len(transactions) == 1
    assert transactions[0].amount == 139.0
    assert transactions[0].type == "debit"
    assert "103458990494" in transactions[0].description


def test_amount_line_after_page_header_repeat():
    service = StatementParserService()
    pdf = type("PDF", (), {"pages": []})()

    class Page1:
        def extract_text(self):
            return "10 Jun 2026 UPI/103458990494/DR/SP OT/HDFC/y.bdsi@hdfcbank"

    class Page2:
        def extract_text(self):
            return """Date Particulars Chq No/Ref No Withdrawal Deposit Balance
S5957245 139.00 0.00 1005178.32"""

    pdf.pages = [Page1(), Page2()]
    transactions = service._parse_pdf_multiline_text(pdf)

    assert len(transactions) == 1
    assert transactions[0].amount == 139.0
    assert transactions[0].type == "debit"


def test_june10_amounts_after_june11_date_line():
    service = StatementParserService()

    class Page1:
        def extract_text(self):
            return """10 Jun 2026 UPI/103458990494/DR/SP
OT/HDFC/y.bdsi@hdfcbank"""

    class Page2:
        def extract_text(self):
            return """Date Particulars Chq No/Ref No Withdrawal Deposit Balance
11 Jun 2026 UPI/616270412304/DR/SPOT
S29776009 147.00 0.00 1005031.32
S5957245 139.00 0.00 1005178.32"""

    pdf = type("PDF", (), {"pages": [Page1(), Page2()]})()
    transactions = sorted(service._parse_pdf_multiline_text(pdf), key=lambda txn: txn.date)

    assert len(transactions) == 2
    assert transactions[0].date.day == 10
    assert transactions[0].amount == 139.0
    assert transactions[0].type == "debit"
    assert "103458990494" in transactions[0].description
    assert transactions[1].date.day == 11
    assert transactions[1].amount == 147.0


def test_deferred_partial_survives_indusind_bank_footer():
    service = StatementParserService()

    class FakePage:
        def extract_text(self):
            return """10 Jun 2026 UPI/103458990494/DR/SP
OT/HDFC/y.bdsi@hdfcbank
IndusInd Bank
S5957245 139.00 0.00 1005178.32"""

    pdf = type("PDF", (), {"pages": [FakePage()]})()
    transactions = service._parse_pdf_multiline_text(pdf)

    assert len(transactions) == 1
    assert transactions[0].amount == 139.0
    assert "103458990494" in transactions[0].description


def test_bare_amount_line_without_reference():
    service = StatementParserService()
    lines = [
        "10 Jun 2026 UPI/103458990494/DR/SPOT/HDFC/y.bdsi@hdfcbank",
        "139.00 0.00 1005178.32",
    ]
    transactions = service._parse_multiline_lines(lines)

    assert len(transactions) == 1
    assert transactions[0].amount == 139.0
    assert transactions[0].type == "debit"


def test_word_ordered_lines_with_split_amounts():
    service = StatementParserService()

    class FakePage:
        def extract_words(self, **kwargs):
            return [
                {"text": "10", "x0": 10, "x1": 20, "top": 100},
                {"text": "Jun", "x0": 22, "x1": 40, "top": 100},
                {"text": "2026", "x0": 42, "x1": 70, "top": 100},
                {"text": "UPI/103458990494/DR/SPOT/HDFC/y.bdsi@hdfcbank", "x0": 120, "x1": 420, "top": 100},
                {"text": "S5957245", "x0": 120, "x1": 180, "top": 112},
                {"text": "139.00", "x0": 300, "x1": 340, "top": 112},
                {"text": "0.00", "x0": 360, "x1": 390, "top": 112},
                {"text": "1005178.32", "x0": 410, "x1": 470, "top": 112},
            ]

    pdf = type("PDF", (), {"pages": [FakePage()]})()
    transactions = service._parse_pdf_word_lines(pdf)

    assert len(transactions) == 1
    assert transactions[0].amount == 139.0
    assert "103458990494" in transactions[0].description


def test_last_transaction_survives_statement_footer():
    service = StatementParserService()
    lines = [
        "11 Jun 2026 UPI/862826891325/DR/AT S28156339 20.00 0.00 1005158.32",
        "UL/YESB/Q681280619@yb",
        "l",
        "10 Jun 2026 UPI/103458990494/DR/SP S5957245 139.00 0.00 1005178.32",
        "OT/HDFC/y.bdsi@hdfcbank",
        "This is a computer generated statement and does not require signature.",
        "Registered office : INDUSIND BANK LTD, 2401, General Thimmayya Road",
    ]
    transactions = sorted(service._parse_multiline_lines(lines), key=lambda txn: txn.date)

    assert len(transactions) == 2
    assert transactions[0].amount == 139.0
    assert transactions[0].type == "debit"
    assert "103458990494" in transactions[0].description
    assert transactions[1].amount == 20.0


def test_last_transaction_before_carried_forward():
    service = StatementParserService()
    pdf = type("PDF", (), {"pages": []})()

    class FakePage:
        def extract_text(self):
            return "\n".join(
                [
                    "27-May-2021 Transfer/Customer Induced IMPS/P2A/114709484373/",
                    "9002/31106093189 259440729204 /INWD48/00/MOB /POTHAPRAGADA KRISHNA",
                    "50,000.00 10,109.30",
                    "31-May-2021 Carried Forward 10,109.30",
                ]
            )

    pdf.pages = [FakePage()]
    transactions = service._parse_pdf_multiline_text(pdf)

    assert len(transactions) == 1
    assert transactions[0].amount == 50000.0
    assert transactions[0].type == "debit"


def test_detect_dr_cr_in_upi():
    assert _detect_txn_type("UPI/519546779547/DR/UR") == "debit"
    assert _detect_txn_type("UPI/108971893382/CR/UR") == "credit"
