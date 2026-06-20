from app.utils.bank import detect_bank_name
from dataclasses import dataclass
from datetime import datetime
import logging
import re
from io import BytesIO

import pandas as pd
import pdfplumber
from pdfminer.pdfdocument import PDFPasswordIncorrect

logger = logging.getLogger(__name__)

DATE_PATTERNS = [
    r"(\d{4}-\d{2}-\d{2})",
    r"(\d{2}/\d{2}/\d{4})",
    r"(\d{2}-\d{2}-\d{4})",
    r"(\d{2}-\w{3}-\d{4})",
    r"(\d{2}\s\w{3}\s\d{4})",
]

DATE_COLUMNS = ("date", "transactiondate", "txndate", "valuedate")
DESCRIPTION_COLUMNS = (
    "particulars",
    "transactiondetails",
    "description",
    "narration",
    "remarks",
    "details",
    "transactionremarks",
)
DEBIT_COLUMNS = (
    "withdrawal",
    "withdrawals",
    "withdrawalamt",
    "withdrawalamount",
    "debit",
    "dr",
    "moneyout",
)
CREDIT_COLUMNS = (
    "deposit",
    "deposits",
    "depositamt",
    "depositamount",
    "credit",
    "cr",
    "moneyin",
)
BALANCE_COLUMNS = ("balance", "closingbalance", "availablebalance")
AMOUNT_COLUMNS = ("amount", "transactionamount")
TYPE_COLUMNS = ("drcr", "crd r", "transactiontype", "txntype", "type")

SKIP_LINE_PATTERNS = re.compile(
    r"brought forward|carried forward|opening balance|closing balance|"
    r"^date\s+particulars|relationship summary|account statement|indusind bank",
    re.I,
)


@dataclass
class ParsedTransaction:
    date: datetime
    description: str
    amount: float
    type: str
    balance: float | None = None


class StatementParserService:
    def parse(self, file_bytes: bytes, file_type: str, pdf_password: str | None = None) -> list[ParsedTransaction]:
        transactions, _bank_name = self.parse_with_metadata(file_bytes, file_type, pdf_password=pdf_password)
        return transactions

    def parse_with_metadata(
        self, file_bytes: bytes, file_type: str, pdf_password: str | None = None
    ) -> tuple[list[ParsedTransaction], str | None]:
        file_type = file_type.lower()
        if file_type == "pdf":
            return self._parse_pdf_with_metadata(file_bytes, pdf_password)
        if file_type == "csv":
            text = file_bytes.decode("utf-8", errors="ignore")
            return self._parse_csv(file_bytes), detect_bank_name(text[:8000])
        if file_type in {"xlsx", "xls", "excel"}:
            return self._parse_excel(file_bytes), None
        raise ValueError(f"Unsupported file type: {file_type}")

    def detect_bank_name(self, file_bytes: bytes, file_type: str, pdf_password: str | None = None) -> str | None:
        _transactions, bank_name = self.parse_with_metadata(file_bytes, file_type, pdf_password=pdf_password)
        return bank_name

    def _parse_pdf_with_metadata(
        self, file_bytes: bytes, pdf_password: str | None = None
    ) -> tuple[list[ParsedTransaction], str | None]:
        try:
            with pdfplumber.open(BytesIO(file_bytes), password=pdf_password or "") as pdf:
                full_text = "\n".join((page.extract_text() or "") for page in pdf.pages)
                bank_name = detect_bank_name(full_text)
                self._dump_pdf_debug(pdf)
                structured = self._parse_pdf_structured(pdf)
                text_parsed = self._parse_pdf_multiline_text(pdf)
                word_parsed = self._parse_pdf_word_lines(pdf)
                combined = structured + text_parsed + word_parsed
                return self._finalize_transactions(combined), bank_name
        except PDFPasswordIncorrect as exc:
            if pdf_password:
                raise ValueError("Incorrect PDF password. Check your bank statement password and try again.") from exc
            raise ValueError(
                "This PDF is password protected. Enter the password (often your DOB or customer ID) and upload again."
            ) from exc
        except Exception as exc:
            if _looks_like_password_protected_pdf(exc):
                if pdf_password:
                    raise ValueError("Incorrect PDF password. Check your bank statement password and try again.") from exc
                raise ValueError(
                    "This PDF is password protected. Enter the password (often your DOB or customer ID) and upload again."
                ) from exc
            raise

    def _parse_pdf(self, file_bytes: bytes, pdf_password: str | None = None) -> list[ParsedTransaction]:
        transactions, _bank_name = self._parse_pdf_with_metadata(file_bytes, pdf_password)
        return transactions

    def _parse_csv(self, file_bytes: bytes) -> list[ParsedTransaction]:
        df = pd.read_csv(BytesIO(file_bytes))
        return self._finalize_transactions(self._parse_dataframe(df))

    def _parse_excel(self, file_bytes: bytes) -> list[ParsedTransaction]:
        df = pd.read_excel(BytesIO(file_bytes))
        return self._finalize_transactions(self._parse_dataframe(df))

    def _parse_dataframe(self, df: pd.DataFrame) -> list[ParsedTransaction]:
        columns = [str(col).strip() for col in df.columns]
        transactions: list[ParsedTransaction] = []

        for _, row in df.iterrows():
            date_val = self._extract_date(row, columns)
            description = self._extract_description(row, columns)
            if description and _should_skip_description(description):
                continue

            amount, txn_type = self._extract_amount_and_type(row, columns)
            balance = self._extract_balance(row, columns)

            if date_val and amount is not None and amount > 0:
                transactions.append(
                    ParsedTransaction(
                        date=date_val,
                        description=(description or "Bank transaction")[:512],
                        amount=abs(amount),
                        type=txn_type,
                        balance=balance,
                    )
                )

        return transactions

    def _dump_pdf_debug(self, pdf) -> None:
        import os

        if os.environ.get("PARSER_DEBUG_DUMP", "").lower() not in {"1", "true", "yes"}:
            return
        try:
            with open("/tmp/pdf_debug.txt", "w", encoding="utf-8") as handle:
                for index, page in enumerate(pdf.pages):
                    handle.write(f"===== PAGE {index} extract_text() =====\n")
                    handle.write((page.extract_text() or "") + "\n")
                    handle.write(f"===== PAGE {index} word-clustered lines =====\n")
                    words = page.extract_words(x_tolerance=2, y_tolerance=3, keep_blank_chars=False)
                    for clustered in _cluster_words_into_lines(words):
                        ordered = sorted(clustered["words"], key=lambda word: word["x0"])
                        handle.write(" ".join(w["text"] for w in ordered) + "\n")
        except Exception:
            logger.exception("Failed to dump PDF debug text")

    def _parse_pdf_structured(self, pdf) -> list[ParsedTransaction]:
        transactions: list[ParsedTransaction] = []
        pending_carry: list[dict] = []

        for page in pdf.pages:
            page_rows, pending_carry = self._parse_pdf_page_words(page, pending_carry)
            if page_rows:
                transactions.extend(self._parse_dataframe(pd.DataFrame(page_rows)))
                continue

            for table in page.extract_tables() or []:
                table_df = self._table_to_dataframe(table)
                if table_df is not None:
                    transactions.extend(self._parse_dataframe(table_df))

        return transactions

    def _parse_pdf_multiline_text(self, pdf) -> list[ParsedTransaction]:
        lines: list[str] = []
        for page in pdf.pages:
            for raw_line in (page.extract_text() or "").splitlines():
                line = raw_line.strip()
                if line:
                    lines.append(line)
        return self._parse_multiline_lines(lines)

    def _parse_pdf_word_lines(self, pdf) -> list[ParsedTransaction]:
        lines: list[str] = []
        for page in pdf.pages:
            words = page.extract_words(x_tolerance=2, y_tolerance=3, keep_blank_chars=False)
            for clustered in _cluster_words_into_lines(words):
                sorted_words = sorted(clustered["words"], key=lambda word: word["x0"])
                line = " ".join(word["text"] for word in sorted_words).strip()
                if line:
                    lines.append(line)
        return self._parse_multiline_lines(lines)

    def _parse_multiline_lines(self, lines: list[str]) -> list[ParsedTransaction]:
        transactions: list[ParsedTransaction] = []
        pending_line = ""
        deferred_partial = ""
        previous_balance: float | None = None

        def flush_pending() -> None:
            nonlocal pending_line, previous_balance
            if not pending_line:
                return
            parsed = self._parse_pdf_line(pending_line, previous_balance)
            if parsed and parsed.amount > 0:
                transactions.append(parsed)
                if parsed.balance is not None:
                    previous_balance = parsed.balance
            pending_line = ""

        def stash_incomplete() -> None:
            nonlocal pending_line, deferred_partial
            if not pending_line:
                return
            if _line_has_transaction_amounts(pending_line):
                flush_pending()
                return
            deferred_partial = pending_line
            pending_line = ""

        def attach_amount_continuation(line: str) -> None:
            nonlocal pending_line, deferred_partial
            if pending_line and _line_has_transaction_amounts(pending_line):
                flush_pending()
            if pending_line:
                pending_line = f"{pending_line} {line}".strip()
            elif deferred_partial:
                pending_line = f"{deferred_partial} {line}".strip()
                deferred_partial = ""

        for line in lines:
            if _is_header_repeat(line):
                stash_incomplete()
                continue

            if SKIP_LINE_PATTERNS.search(line) or _looks_like_footer_line(line):
                stash_incomplete()
                continue

            if _is_transaction_line(line):
                stash_incomplete()
                pending_line = line
            elif _is_amount_continuation_line(line):
                attach_amount_continuation(line)
            elif pending_line or deferred_partial:
                if pending_line and _line_has_transaction_amounts(pending_line):
                    if not _is_description_continuation_line(line):
                        flush_pending()
                if pending_line:
                    pending_line = f"{pending_line} {line}".strip()
                elif deferred_partial:
                    deferred_partial = f"{deferred_partial} {line}".strip()

        flush_pending()
        return transactions

    def _parse_pdf_page_words(
        self, page, pending_carry: list[dict] | None = None
    ) -> tuple[list[dict[str, str]], list[dict]]:
        words = page.extract_words(x_tolerance=2, y_tolerance=3, keep_blank_chars=False)
        if not words:
            return [], pending_carry or []

        lines = _cluster_words_into_lines(words)
        header = _find_header_line(lines)
        if not header:
            return [], pending_carry or []

        column_bounds = _column_bounds_from_header(header)
        if not column_bounds:
            return [], pending_carry or []

        rows: list[dict[str, str]] = []
        header_top = header["top"]
        pending_lines: list[dict] = list(pending_carry or [])
        pending_carry = []

        def flush_pending_row() -> None:
            nonlocal pending_lines
            if not pending_lines:
                return

            merged_text = " ".join(line["text"] for line in pending_lines).strip()
            merged_words: list[dict] = []
            for line in pending_lines:
                merged_words.extend(line["words"])
            pending_lines = []

            if _should_skip_description(merged_text):
                return

            parsed = self._parse_pdf_line(merged_text)
            if parsed and parsed.amount > 0:
                rows.append(
                    {
                        "Date": parsed.date.strftime("%d %b %Y"),
                        "Particulars": parsed.description,
                        "Chq No/Ref No": "",
                        "Withdrawal": str(parsed.amount) if parsed.type == "debit" else "0",
                        "Deposit": str(parsed.amount) if parsed.type == "credit" else "0",
                        "Balance": str(parsed.balance or ""),
                    }
                )
                return

            if not _line_starts_with_date(merged_text):
                return

            row = _assign_words_to_columns(merged_words, column_bounds)
            if row.get("Date"):
                rows.append(row)

        def stash_incomplete_row() -> None:
            nonlocal pending_lines
            if not pending_lines:
                return
            merged = " ".join(line["text"] for line in pending_lines).strip()
            if _line_has_transaction_amounts(merged):
                flush_pending_row()
                return
            pending_carry.extend(pending_lines)
            pending_lines = []

        for line in lines:
            if line["top"] <= header_top + 2:
                continue

            line_text = line["text"]
            if _is_header_repeat(line_text):
                stash_incomplete_row()
                continue

            if SKIP_LINE_PATTERNS.search(line_text) or _looks_like_footer_line(line_text):
                stash_incomplete_row()
                continue

            if _line_starts_with_date(line_text):
                if pending_lines:
                    merged = " ".join(l["text"] for l in pending_lines)
                    if _line_has_transaction_amounts(merged):
                        flush_pending_row()
                    else:
                        pending_carry.extend(pending_lines)
                        pending_lines = []
                pending_lines = [line]
            elif _is_amount_continuation_line(line_text):
                if pending_lines:
                    merged = " ".join(l["text"] for l in pending_lines)
                    if _line_has_transaction_amounts(merged):
                        flush_pending_row()
                if pending_lines:
                    pending_lines.append(line)
                elif pending_carry:
                    pending_lines = pending_carry + [line]
                    pending_carry = []
            elif _is_transaction_line(line_text):
                if pending_lines:
                    merged = " ".join(l["text"] for l in pending_lines)
                    if _line_has_transaction_amounts(merged):
                        flush_pending_row()
                    else:
                        pending_carry.extend(pending_lines)
                        pending_lines = []
                pending_lines = [line]
            elif pending_lines or pending_carry:
                if pending_lines:
                    merged = " ".join(line["text"] for line in pending_lines).strip()
                    if _line_has_transaction_amounts(merged) and not _is_description_continuation_line(line_text):
                        flush_pending_row()
                if not pending_lines and pending_carry:
                    pending_lines = pending_carry
                    pending_carry = []
                pending_lines.append(line)

        if pending_lines:
            merged = " ".join(line["text"] for line in pending_lines).strip()
            if _line_has_transaction_amounts(merged):
                flush_pending_row()
            else:
                pending_carry.extend(pending_lines)
                pending_lines = []

        return rows, pending_carry

    def _table_to_dataframe(self, table: list[list]) -> pd.DataFrame | None:
        if not table:
            return None

        header_idx = None
        for index, row in enumerate(table):
            row_text = " ".join(str(cell or "") for cell in row).lower()
            if "date" in row_text and (
                "withdrawal" in row_text or "deposit" in row_text or "particulars" in row_text
            ):
                header_idx = index
                break

        if header_idx is None:
            return None

        headers = [str(cell or "").strip() for cell in table[header_idx]]
        rows: list[list[str]] = []

        for row in table[header_idx + 1 :]:
            if not any(cell not in (None, "") for cell in row):
                continue

            cells = [str(cell or "").strip() for cell in row]
            if _is_header_repeat(" ".join(cells).lower()):
                continue

            width = len(headers)
            rows.append(cells + [""] * max(0, width - len(cells)))

        if not rows:
            return None

        return pd.DataFrame(rows, columns=headers)

    def _parse_pdf_line(self, line: str, previous_balance: float | None = None) -> ParsedTransaction | None:
        line = line.strip()
        if not line or len(line) < 8 or SKIP_LINE_PATTERNS.search(line):
            return None

        date_match = None
        for pattern in DATE_PATTERNS:
            date_match = re.search(pattern, line)
            if date_match:
                break
        if not date_match:
            return None

        date_val = self._parse_date_string(date_match.group(1))
        if not date_val:
            return None

        description = line[date_match.end() :].strip()
        trailing_amounts = _extract_trailing_amounts(description, max_count=3)
        if trailing_amounts:
            tokens = description.split()
            amount_tokens_to_remove = len(trailing_amounts)
            cleaned_tokens: list[str] = []
            for token in reversed(tokens):
                if amount_tokens_to_remove and _parse_amount_token(token) is not None:
                    amount_tokens_to_remove -= 1
                    continue
                cleaned_tokens.insert(0, token)
            description = " ".join(cleaned_tokens).strip()

        amount: float | None = None
        balance: float | None = None
        txn_type: str | None = None

        if len(trailing_amounts) >= 3:
            withdrawal, deposit, balance = trailing_amounts[-3], trailing_amounts[-2], trailing_amounts[-1]
            if withdrawal > 0:
                amount, txn_type = withdrawal, "debit"
            elif deposit > 0:
                amount, txn_type = deposit, "credit"
        elif len(trailing_amounts) == 2:
            txn_amount, balance = trailing_amounts[0], trailing_amounts[1]
            amount, txn_type = _resolve_two_amount_line(txn_amount, balance, previous_balance, line)
        elif len(trailing_amounts) == 1:
            balance = trailing_amounts[0]
            if previous_balance is not None:
                delta = balance - previous_balance
                if abs(delta) > 0:
                    amount, txn_type = abs(delta), "credit" if delta > 0 else "debit"

        if amount is None or amount <= 0:
            return None

        txn_type = txn_type or _detect_txn_type(line) or "debit"
        if not description:
            description = "Bank transaction"

        return ParsedTransaction(
            date=date_val,
            description=description[:512],
            amount=amount,
            type=txn_type,
            balance=balance,
        )

    def _extract_date(self, row: pd.Series, columns: list[str]) -> datetime | None:
        column = _resolve_column(columns, DATE_COLUMNS)
        if column and pd.notna(row[column]):
            return self._parse_date_string(str(row[column]))
        return None

    def _extract_description(self, row: pd.Series, columns: list[str]) -> str | None:
        column = _resolve_column(columns, DESCRIPTION_COLUMNS)
        if column and pd.notna(row[column]):
            text = str(row[column]).strip()
            return text[:512] if text else None
        return None

    def _extract_amount_and_type(self, row: pd.Series, columns: list[str]) -> tuple[float | None, str]:
        withdrawal_col = _resolve_column(columns, DEBIT_COLUMNS)
        deposit_col = _resolve_column(columns, CREDIT_COLUMNS)

        if withdrawal_col:
            withdrawal_amount = _parse_amount(row[withdrawal_col])
            if withdrawal_amount is not None and withdrawal_amount > 0:
                return withdrawal_amount, "debit"

        if deposit_col:
            deposit_amount = _parse_amount(row[deposit_col])
            if deposit_amount is not None and deposit_amount > 0:
                return deposit_amount, "credit"

        return None, "debit"

    def _extract_balance(self, row: pd.Series, columns: list[str]) -> float | None:
        column = _resolve_column(columns, BALANCE_COLUMNS)
        if column and pd.notna(row[column]):
            return _parse_amount(row[column])
        return None

    def _parse_date_string(self, value: str) -> datetime | None:
        value = value.strip()
        formats = ["%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d %b %Y", "%d-%b-%Y"]
        for fmt in formats:
            try:
                return datetime.strptime(value, fmt)
            except ValueError:
                continue
        try:
            parsed = pd.to_datetime(value, dayfirst=True, errors="coerce")
            if pd.isna(parsed):
                return None
            return parsed.to_pydatetime()
        except Exception:
            logger.debug("Unable to parse date value=%s", value)
            return None

    def _finalize_transactions(self, transactions: list[ParsedTransaction]) -> list[ParsedTransaction]:
        valid = [txn for txn in transactions if txn.amount and txn.amount > 0]
        valid = _dedupe_transactions(valid)

        if not valid:
            raise ValueError(
                "No transactions found in the PDF. Try CSV/Excel export, or unlock the PDF if it is password protected."
            )

        return valid


def _normalize_column_name(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", str(name).strip().lower())


def _resolve_column(columns: list[str], patterns: tuple[str, ...]) -> str | None:
    normalized = {_normalize_column_name(column): column for column in columns}
    for pattern in patterns:
        norm_pattern = _normalize_column_name(pattern)
        for norm_column, original in normalized.items():
            if norm_pattern in norm_column or norm_column.startswith(norm_pattern):
                return original
    return None


def _parse_amount(value) -> float | None:
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return None

    text = str(value).strip()
    if not text or text in {"-", "--", "NA", "N/A", "na", "n/a"}:
        return None

    text = text.replace(",", "").replace("₹", "").replace("INR", "").strip()
    text = re.sub(r"\s*(dr|cr|debit|credit)\s*$", "", text, flags=re.I).strip()
    if not text or text == "-":
        return None

    token_amount = _parse_amount_token(text)
    if token_amount is not None:
        return token_amount

    match = re.search(r"[\d,]+\.?\d*", text)
    if match:
        return abs(float(match.group().replace(",", "")))
    return None


def _parse_amount_token(token: str) -> float | None:
    text = token.strip().replace("₹", "").replace("INR", "").replace(",", "")
    if not text or text in {"-", "--"}:
        return None
    if re.search(r"[A-Za-zX*]", text):
        return None
    if not re.fullmatch(r"\d+\.\d+", text):
        return None
    return abs(float(text))


def _looks_like_footer_line(line: str) -> bool:
    lowered = line.lower()
    return bool(
        re.search(
            r"computer generated statement|phones banking|reachus@|www\.indusind|"
            r"registered office|service tax registration|grievance officer|"
            r"corporate identify|downloaded from indie|acronyms:|mechanism\.pdf",
            lowered,
        )
    )


def _is_description_continuation_line(line: str) -> bool:
    stripped = line.strip()
    if not stripped:
        return False
    if (
        _is_transaction_line(stripped)
        or _is_amount_continuation_line(stripped)
        or _is_header_repeat(stripped)
        or SKIP_LINE_PATTERNS.search(stripped)
        or _looks_like_footer_line(stripped)
    ):
        return False
    if re.search(r"[@/]", stripped):
        return True
    if re.fullmatch(r"[A-Za-z]{1,4}", stripped):
        return True
    if re.match(r"^[A-Za-z0-9][\w/.@-]{0,80}$", stripped):
        return True
    return False


def _find_date_in_line(line: str) -> re.Match[str] | None:
    for pattern in DATE_PATTERNS:
        match = re.search(pattern, line)
        if match:
            return match
    return None


def _is_transaction_line(line: str) -> bool:
    if _line_starts_with_date(line):
        return True
    if _find_date_in_line(line) and re.search(
        r"UPI/|NEFT|IMPS|ACH\s|Transfer/|ATM|WDL|/DR/|/CR/",
        line,
        re.I,
    ):
        return True
    return False


def _is_amount_continuation_line(line: str) -> bool:
    stripped = line.strip()
    if re.match(r"^[A-Z]?\d{4,}\s+[\d,]+\.\d{2}\s+[\d,]+\.\d{2}", stripped):
        return True
    if re.match(r"^[\d,]+\.\d{2}\s+[\d,]+\.\d{2}\s+[\d,]+\.\d{2}", stripped):
        return True
    if re.match(r"^[\d,]+\.\d{2}\s+[\d,]+\.\d{2}$", stripped):
        return True
    return False


def _line_has_transaction_amounts(line: str) -> bool:
    if _is_amount_continuation_line(line):
        return True

    date_match = _find_date_in_line(line)
    if not date_match:
        return False

    amounts = _extract_trailing_amounts(line[date_match.end() :].strip(), max_count=3)
    if len(amounts) >= 3:
        return amounts[-3] > 0 or amounts[-2] > 0
    if len(amounts) == 2:
        return amounts[0] > 0
    if len(amounts) == 1:
        return amounts[0] > 0
    return False


def _extract_trailing_amounts(text: str, max_count: int = 3) -> list[float]:
    tokens = text.split()
    amounts: list[float] = []

    for token in reversed(tokens):
        parsed = _parse_amount_token(token)
        if parsed is not None:
            amounts.insert(0, parsed)
            if len(amounts) >= max_count:
                break
        elif amounts:
            break

    return amounts


def _detect_txn_type(text: str) -> str | None:
    if re.search(r"/DR/", text, re.I):
        return "debit"
    if re.search(r"/CR/", text, re.I):
        return "credit"
    if re.search(r"\bdebit\b|withdrawal|withdraw|atm cash|\bwdl\b|neft debit", text, re.I):
        return "debit"
    if re.search(r"\bcredit\b|deposit|salary|refund", text, re.I):
        return "credit"
    return None


def _resolve_two_amount_line(
    txn_amount: float,
    balance: float,
    previous_balance: float | None,
    line: str,
) -> tuple[float | None, str | None]:
    detected = _detect_txn_type(line)

    if previous_balance is not None:
        delta = round(balance - previous_balance, 2)
        if abs(delta) > 0:
            if abs(abs(delta) - txn_amount) <= max(0.05, txn_amount * 0.01):
                return abs(delta), "credit" if delta > 0 else "debit"
            if abs(delta) < txn_amount:
                return abs(delta), "credit" if delta > 0 else "debit"

    if detected:
        return txn_amount, detected

    if previous_balance is not None:
        if balance > previous_balance:
            return txn_amount, "credit"
        if balance < previous_balance:
            return txn_amount, "debit"

    return txn_amount, detected


def _should_skip_description(text: str) -> bool:
    lowered = text.strip().lower()
    return bool(
        SKIP_LINE_PATTERNS.search(lowered)
        or lowered.startswith("carried forward")
        or lowered.startswith("brought forward")
    )


def _words_from_text_line(line_text: str, source_lines: list[dict]) -> list[dict]:
    merged_words: list[dict] = []
    target = line_text.strip()

    for line in source_lines:
        text = line["text"].strip()
        if not text:
            continue
        if text in target:
            merged_words.extend(line["words"])

    if merged_words:
        return merged_words

    return [
        {"text": token, "x0": float(index * 12), "x1": float(index * 12 + 10)}
        for index, token in enumerate(line_text.split())
    ]


def _line_starts_with_date(line: str) -> bool:
    return any(re.match(pattern, line) for pattern in DATE_PATTERNS)


def _is_header_repeat(line_text: str) -> bool:
    lowered = line_text.lower()
    return "date" in lowered and "particulars" in lowered and ("withdrawal" in lowered or "deposit" in lowered)


def _cluster_words_into_lines(words: list[dict]) -> list[dict]:
    if not words:
        return []

    sorted_words = sorted(words, key=lambda word: (round(word["top"], 1), word["x0"]))
    lines: list[dict] = []
    current_line: list[dict] = []
    current_top: float | None = None

    for word in sorted_words:
        top = round(word["top"], 1)
        if current_top is None or abs(top - current_top) <= 3:
            current_line.append(word)
            current_top = top if current_top is None else current_top
        else:
            if current_line:
                lines.append(_line_from_words(current_line))
            current_line = [word]
            current_top = top

    if current_line:
        lines.append(_line_from_words(current_line))

    return lines


def _line_from_words(words: list[dict]) -> dict:
    words = sorted(words, key=lambda word: word["x0"])
    return {
        "top": words[0]["top"],
        "text": " ".join(word["text"] for word in words),
        "words": words,
    }


def _find_header_line(lines: list[dict]) -> dict | None:
    for line in lines:
        lowered = line["text"].lower()
        if "date" in lowered and "particulars" in lowered and (
            "withdrawal" in lowered or "deposit" in lowered
        ):
            return line
    return None


def _column_bounds_from_header(header_line: dict) -> list[tuple[str, float, float]] | None:
    merged_text = header_line["text"]
    labels: list[tuple[str, float]] = []

    for match in re.finditer(
        r"(Date|Particulars|Chq\s*No/?Ref\s*No|Withdrawal|Deposit|Balance)",
        merged_text,
        re.I,
    ):
        label = _normalize_column_name(match.group(1))
        if label.startswith("chq"):
            label = "refno"
        labels.append((label, float(match.start())))

    if len(labels) < 5:
        header_words = sorted(header_line["words"], key=lambda word: word["x0"])
        labels = []
        for word in header_words:
            token = _normalize_column_name(word["text"])
            if token in {"date", "particulars", "particular", "withdrawal", "deposit", "balance"}:
                labels.append((token, word["x0"]))
            elif token in {"chq", "ref", "no", "refno"}:
                if labels and labels[-1][0] != "refno":
                    labels.append(("refno", word["x0"]))

    if len(labels) < 4:
        return None

    page_width = max(word["x1"] for word in header_line["words"]) + 40
    bounds: list[tuple[str, float, float]] = []
    for index, (label, left) in enumerate(labels):
        right = labels[index + 1][1] if index + 1 < len(labels) else page_width
        bounds.append((label, left, right))

    return bounds


def _assign_words_to_columns(words: list[dict], bounds: list[tuple[str, float, float]]) -> dict[str, str]:
    columns: dict[str, list[str]] = {label: [] for label, _, _ in bounds}

    for word in sorted(words, key=lambda item: item["x0"]):
        center = word["x0"]
        for label, left, right in bounds:
            if left <= center < right:
                columns[label].append(word["text"])
                break

    row = {label: " ".join(parts).strip() for label, parts in columns.items()}

    return {
        "Date": row.get("date", ""),
        "Particulars": row.get("particulars", row.get("particular", "")),
        "Chq No/Ref No": row.get("refno", ""),
        "Withdrawal": row.get("withdrawal", ""),
        "Deposit": row.get("deposit", ""),
        "Balance": row.get("balance", ""),
    }


def _transaction_key(txn: ParsedTransaction) -> str:
    ref = re.search(r"UPI/\d+", txn.description)
    if ref:
        return ref.group(0)
    return txn.description.strip().lower()[:80]


def _dedupe_transactions(transactions: list[ParsedTransaction]) -> list[ParsedTransaction]:
    grouped: dict[tuple, list[ParsedTransaction]] = {}

    for txn in transactions:
        key = (txn.date.date(), txn.type, _transaction_key(txn))
        grouped.setdefault(key, []).append(txn)

    unique: list[ParsedTransaction] = []
    for group in grouped.values():
        if len(group) == 1:
            unique.append(group[0])
            continue

        reasonable = [txn for txn in group if txn.amount < 1_000_000]
        pool = reasonable or group
        best = min(pool, key=lambda txn: txn.amount)
        unique.append(best)

    unique.sort(key=lambda txn: txn.date)
    return unique


def _looks_like_password_protected_pdf(exc: Exception) -> bool:
    message = str(exc).lower()
    return "password" in message or "encrypted" in message or "decrypt" in message
