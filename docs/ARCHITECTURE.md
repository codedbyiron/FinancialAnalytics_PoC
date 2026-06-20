# Architecture

## Overview

FinAI Expense Tracker is a monorepo with three deployable services:

1. **Frontend** — Next.js SPA with JWT stored in `localStorage`
2. **Backend** — FastAPI REST API
3. **PostgreSQL** — Persistent storage for users, statements metadata, and transactions

Bank statement **files** are stored in AWS S3. The database stores metadata and parsed transactions only.

## Request flow

### Statement upload

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as FastAPI
    participant S3 as AWS S3
    participant DB as PostgreSQL

    U->>FE: Upload PDF/CSV/Excel
    FE->>API: POST /api/statements/upload
    API->>S3: Store original file
    API->>API: Parse transactions
    API->>API: Detect bank + categorize
    API->>API: Deduplicate
    API->>DB: Save statement + transactions
    API-->>FE: Statement summary
    FE-->>U: Show transaction count
```

### AI chat (RAG)

```mermaid
sequenceDiagram
    participant U as User
    participant API as FastAPI
    participant DB as PostgreSQL
    participant OAI as OpenAI

    U->>API: POST /api/ai/chat
    API->>DB: Load user profile
    API->>DB: Retrieve relevant transactions
    API->>API: Build financial context
    API->>OAI: Chat completion with context
    OAI-->>API: Response
    API-->>U: Reply + referenced transactions
```

## Backend modules

```
backend/app/
├── api/routes/       # Thin HTTP handlers
├── services/         # Business logic (parser, statements, dashboard)
├── repositories/     # SQLAlchemy queries
├── models/           # ORM models (User, Statement, Transaction)
├── schemas/          # Pydantic request/response types
├── ai/
│   ├── categorizer.py      # Rule + OpenAI categorization
│   ├── chat.py             # RAG chat engine
│   └── financial_context.py # Profile + transaction serialization
├── auth/             # JWT creation, password hashing
├── storage/          # S3 upload/download
└── utils/            # Bank detection, serializers
```

### Key design choices

| Decision | Rationale |
|----------|-----------|
| Repository pattern | Keeps route handlers thin; easier to test |
| S3 for files, Postgres for data | Files can be large; transactions need querying |
| Rule-based + AI categorization | Works without OpenAI; AI improves accuracy |
| Duplicate detection on ingest | Users often re-upload overlapping statements |
| Insights caching (10 min) | Avoids slow dashboard loads and OpenAI cost |
| Authenticated download proxy | S3 URLs never exposed to browser directly |

## Frontend structure

```
frontend/
├── app/                    # Next.js App Router pages
│   ├── dashboard/          # Charts + AI insights
│   ├── transactions/       # Category tagging
│   ├── statements/         # Upload + file management
│   ├── chat/               # AI assistant
│   ├── profile/            # Financial profile
│   ├── login/ & signup/
├── components/             # Shared UI (Navbar, charts, upload)
├── hooks/useAuth.tsx       # JWT auth context
├── services/api.ts         # Typed API client
├── charts/                 # Recharts wrappers
└── lib/                    # Categories, cache, validation
```

Auth flow:

1. Login → store JWT in `localStorage`
2. `AuthProvider` loads user via `GET /api/auth/me`
3. Protected pages use `useRequireAuth()` → redirect to `/login`

## Data model

```mermaid
erDiagram
    User ||--o{ Statement : uploads
    User ||--o{ Transaction : owns
    Statement ||--o{ Transaction : contains

    User {
        int id PK
        string email
        string full_name
        date date_of_birth
        decimal monthly_income
        decimal monthly_savings_goal
        decimal monthly_rent
        decimal monthly_emi
    }

    Statement {
        int id PK
        int user_id FK
        string file_name
        string s3_key
        string status
        string bank_name
    }

    Transaction {
        int id PK
        int user_id FK
        int statement_id FK
        date transaction_date
        string description
        decimal amount
        string transaction_type
        string category
        string bank_name
    }
```

## Parser pipeline

1. **Detect format** — PDF, CSV, or Excel
2. **Extract rows** — pdfplumber for PDF; pandas for CSV/Excel
3. **Normalize columns** — map Date, Description, Debit, Credit, Balance
4. **Detect bank** — IFSC codes, header text, known patterns
5. **Categorize** — keyword rules first, OpenAI fallback
6. **Deduplicate** — fuzzy match on date + amount + description

Supported Indian banks include HDFC, ICICI, SBI, IndusInd, with generic fallback for other formats.

## Security model

- All `/api/*` user endpoints require valid JWT
- Queries always filter by `user_id` from token
- S3 bucket is private; ECS task role has `s3:GetObject` / `s3:PutObject`
- Production secrets via AWS Secrets Manager when `USE_AWS_SECRETS=true`
- CORS restricted to configured origins

## Deployment topology (AWS)

See [terraform/README.md](../terraform/README.md).

```
Internet → ALB → ECS (Frontend + Backend) → RDS PostgreSQL
                              ↓
                         S3 (statements)
                              ↓
                    Secrets Manager (DB URL, JWT, OpenAI)
```

## Caching

| Cache | Location | TTL | Purpose |
|-------|----------|-----|---------|
| AI insights | Backend in-memory + frontend sessionStorage | ~10 min | Fast dashboard |
| JWT | Frontend localStorage | Until logout | Auth |

Clear insights cache when: profile updated, categories changed, statements deleted.
