# Backend

FastAPI application for FinAI Expense Tracker.

See the [root README](../README.md) for full setup. This file covers backend-specific development.

## Quick start

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

## With Docker (recommended)

From the repo root:

```bash
docker compose up --build backend
```

## Project layout

```
backend/app/
├── main.py              # App entry, router registration
├── api/routes/          # HTTP endpoints
├── services/            # Parser, statements, dashboard logic
├── repositories/        # Database queries
├── models/              # SQLAlchemy ORM
├── schemas/             # Pydantic types
├── ai/                  # Categorization, chat, insights
├── auth/                # JWT + password hashing
├── storage/             # S3 client
├── constants/           # Shared category list
└── utils/               # Bank detection, serializers
```

## Environment

Copy `.env.example` to `.env`. Key variables:

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET_KEY` | Token signing secret |
| `S3_BUCKET_NAME` | Statement file storage |
| `OPENAI_API_KEY` | AI features (optional) |
| `CORS_ORIGINS` | Allowed frontend origins |

## Testing

```bash
cd backend
pytest                    # all tests
pytest tests/test_parser_indusind.py -v   # single file
pytest --cov=app          # with coverage
```

## Adding a new API endpoint

1. Add schema in `app/schemas/`
2. Add repository method in `app/repositories/` if needed
3. Add route in `app/api/routes/`
4. Register router in `app/main.py` if new file
5. Add test in `tests/`
6. Update [docs/API.md](../docs/API.md)

## Parser debugging

Set in `docker-compose.yml` or shell:

```bash
PARSER_DEBUG_DUMP=1 docker compose up backend
```

## Docs

- [API reference](../docs/API.md)
- [Architecture](../docs/ARCHITECTURE.md)
- [Getting started](../docs/GETTING_STARTED.md)
