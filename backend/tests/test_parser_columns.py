import pandas as pd

from app.services.parser_service import StatementParserService, _parse_amount, _resolve_column


def test_resolve_bank_statement_columns():
    columns = ["Date", "Particulars", "Chq No/Ref No", "Withdrawal", "Deposit", "Balance"]
    assert _resolve_column(columns, ("withdrawal",)) == "Withdrawal"
    assert _resolve_column(columns, ("deposit",)) == "Deposit"
    assert _resolve_column(columns, ("particulars",)) == "Particulars"
    assert _resolve_column(columns, ("date",)) == "Date"


def test_parse_withdrawal_and_deposit_columns():
    df = pd.DataFrame(
        [
            {
                "Date": "01/01/2025",
                "Particulars": "SALARY CREDIT",
                "Chq No/Ref No": "",
                "Withdrawal": "",
                "Deposit": "50,000.00",
                "Balance": "50,000.00",
            },
            {
                "Date": "02/01/2025",
                "Particulars": "UPI-SWIGGY",
                "Chq No/Ref No": "UPI123",
                "Withdrawal": "450.00",
                "Deposit": "",
                "Balance": "49,550.00",
            },
            {
                "Date": "03/01/2025",
                "Particulars": "AMAZON PAY",
                "Chq No/Ref No": "",
                "Withdrawal": "2,499.00",
                "Deposit": "-",
                "Balance": "47,051.00",
            },
        ]
    )

    transactions = StatementParserService()._parse_dataframe(df)

    assert len(transactions) == 3
    assert transactions[0].type == "credit"
    assert transactions[0].amount == 50000.0
    assert transactions[1].type == "debit"
    assert transactions[1].amount == 450.0
    assert transactions[2].type == "debit"
    assert transactions[2].amount == 2499.0


def test_parse_amount_handles_commas_and_dashes():
    assert _parse_amount("2,499.00") == 2499.0
    assert _parse_amount("-") is None
    assert _parse_amount("") is None
