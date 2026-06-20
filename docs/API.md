# API Reference

Base URL (local): `http://localhost:8000`

All authenticated endpoints require:

```
Authorization: Bearer <access_token>
```

Get a token via `POST /api/auth/login`.

Interactive Swagger UI: http://localhost:8000/docs

---

## Authentication

### POST `/api/auth/signup`

Register a new user.

**Request body:**

```json
{
  "email": "user@example.com",
  "password": "securepassword",
  "full_name": "Rohit Ahuja"
}
```

`full_name` is optional.

**Response:** `201` — User object

---

### POST `/api/auth/login`

**Request body:**

```json
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

**Response:**

```json
{
  "access_token": "eyJ...",
  "token_type": "bearer"
}
```

---

### POST `/api/auth/logout`

Invalidate session. Requires JWT.

**Response:** `{ "message": "Logged out" }`

---

### GET `/api/auth/me`

Current user profile. Requires JWT.

**Response:**

```json
{
  "id": 1,
  "email": "user@example.com",
  "full_name": "Rohit Ahuja",
  "date_of_birth": "1995-06-15",
  "monthly_income": "85000.00",
  "monthly_savings_goal": "10000.00",
  "monthly_rent": "15000.00",
  "monthly_emi": "8000.00",
  "created_at": "2026-01-01T00:00:00Z"
}
```

---

## Profile

### GET `/api/profile`

Same fields as `/api/auth/me`. Requires JWT.

### PATCH `/api/profile`

Update financial profile. All fields optional.

**Request body:**

```json
{
  "full_name": "Rohit Ahuja",
  "date_of_birth": "1995-06-15",
  "monthly_income": 85000,
  "monthly_savings_goal": 10000,
  "monthly_rent": 15000,
  "monthly_emi": 8000
}
```

Pass `null` to clear a field.

---

## Statements

### POST `/api/statements/upload`

Upload a bank statement. `multipart/form-data`.

| Field | Type | Required |
|-------|------|----------|
| `file` | File | Yes |
| `pdf_password` | string | No (for locked PDFs) |

Supported types: PDF, CSV, XLS, XLSX. Max size: `MAX_UPLOAD_SIZE_MB` (default 10 MB).

**Response:**

```json
{
  "id": 1,
  "file_name": "statement.pdf",
  "file_type": "pdf",
  "status": "processed",
  "transaction_count": 42,
  "bank_name": "IndusInd Bank",
  "uploaded_at": "2026-06-20T10:00:00Z"
}
```

---

### GET `/api/statements`

List all statements for the current user.

---

### GET `/api/statements/{id}/download`

Download the original uploaded file. Returns file bytes with appropriate `Content-Disposition` header.

---

### DELETE `/api/statements/{id}`

Delete one statement and its transactions.

**Response:**

```json
{
  "statement_id": 1,
  "transactions_deleted": 42
}
```

---

### DELETE `/api/statements/all`

Delete all statements and transactions for the current user.

**Response:**

```json
{
  "statements_deleted": 3,
  "transactions_deleted": 156
}
```

---

## Transactions

### GET `/api/transactions/categories`

List valid category names (no auth required on categories list in some setups; here it follows router auth).

Categories: `Food`, `Travel`, `Shopping`, `Rent`, `Utilities`, `Healthcare`, `Investment`, `Entertainment`, `Salary`, `Transfer`, `Miscellaneous`.

---

### GET `/api/transactions`

List transactions with optional filters.

| Query param | Type | Description |
|-------------|------|-------------|
| `keyword` | string | Search description |
| `category` | string | Filter by category |
| `limit` | int | Max results (1–500, default 100) |

**Response:** Array of transaction objects.

```json
[
  {
    "id": 1,
    "statement_id": 1,
    "transaction_date": "2026-06-10",
    "description": "ZOMATO",
    "amount": "680.00",
    "transaction_type": "debit",
    "balance": "112937.00",
    "category": "Food",
    "bank_name": "HDFC Bank",
    "created_at": "2026-06-20T10:00:00Z"
  }
]
```

---

### PATCH `/api/transactions/{id}`

Update transaction category.

**Request body:**

```json
{
  "category": "Food"
}
```

---

## Dashboard

### GET `/api/dashboard`

Aggregated analytics for the current user.

**Response:**

```json
{
  "overview": {
    "total_income": "85000.00",
    "total_expenses": "12500.00",
    "savings": "72500.00",
    "current_month_spend": "4200.00"
  },
  "monthly_spend_trend": [
    { "month": "2026-05", "amount": "3800.00" }
  ],
  "category_wise_spend": [
    { "category": "Food", "amount": "2100.00" }
  ],
  "income_vs_expense": [
    { "month": "2026-05", "income": "85000.00", "expense": "12500.00" }
  ]
}
```

---

## AI

### POST `/api/ai/insights`

Generate spending insights. Cached per user for ~10 minutes.

**Request body:** `{}`

**Response:**

```json
{
  "spending_summary": "You spent ₹12,500 this period...",
  "top_expense_categories": ["Food", "Shopping", "Travel"],
  "savings_suggestions": ["Reduce food delivery by 20%..."],
  "unusual_spending": ["Large one-time Amazon purchase"]
}
```

---

### POST `/api/ai/chat`

Financial assistant with RAG over transactions.

**Request body:**

```json
{
  "message": "How can I save ₹5000 per month?",
  "history": [
    { "role": "user", "content": "What's my biggest expense?" },
    { "role": "assistant", "content": "Food delivery is your top category..." }
  ]
}
```

**Response:**

```json
{
  "reply": "Based on your transactions...",
  "referenced_transactions": [ /* subset of transactions used */ ]
}
```

---

## Health

### GET `/health`

Liveness probe.

### GET `/health/ready`

Readiness probe (checks database connectivity).

---

## Error responses

Standard FastAPI error format:

```json
{
  "detail": "Human-readable error message"
}
```

| Status | Meaning |
|--------|---------|
| 400 | Invalid input |
| 401 | Missing or invalid JWT |
| 404 | Resource not found |
| 413 | File too large |
| 422 | Validation error |
