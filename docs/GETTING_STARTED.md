# Getting Started

This guide walks you through running FinAI Expense Tracker locally from a fresh clone.

## 1. Clone the repository

```bash
git clone https://github.com/rohit1204/ai-expense-tracker.git
cd ai-expense-tracker
```

## 2. Configure environment files

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

### Backend (`backend/.env`)

**Minimum required for local Docker:**

```env
JWT_SECRET_KEY=dev-secret-change-in-production
S3_BUCKET_NAME=your-s3-bucket-name
AWS_REGION=ap-south-1
```

**AWS credentials** — choose one:

- **Option A:** Leave `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` empty. Docker mounts `~/.aws` from your machine. Run `aws configure` first.
- **Option B:** Set keys directly in `.env` (not recommended for shared machines).

**OpenAI (optional):**

```env
OPENAI_API_KEY=sk-your-key
OPENAI_MODEL=gpt-4o-mini
```

Without OpenAI, the app still works using rule-based categorization. AI chat and insights will return fallback messages or simpler output.

### Frontend (`frontend/.env.local`)

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## 3. Start with Docker Compose

```bash
docker compose up --build
```

Services started:

| Container | Port | Role |
|-----------|------|------|
| `expense-tracker-postgres` | 5432 | PostgreSQL database |
| `expense-tracker-backend` | 8000 | FastAPI API |
| `expense-tracker-frontend` | 3000 | Next.js app |

Wait until all health checks pass, then open http://localhost:3000.

### Run in background

```bash
docker compose up --build -d
docker compose logs -f backend   # tail backend logs
docker compose down              # stop everything
```

## 4. Create an account

1. Go to http://localhost:3000/signup
2. Enter email, password, and optionally your name
3. You'll be redirected to the dashboard

## 5. Upload your first statement

### Using sample data

Upload `sample-data/sample-statement.csv` from the **Statements** page. This is the fastest way to explore the app without real bank data.

### Using a real statement

Supported formats:

| Format | Notes |
|--------|-------|
| **CSV** | Date, Description, Debit/Credit columns |
| **Excel** | `.xlsx` / `.xls` with similar columns |
| **PDF** | Indian bank statements (HDFC, ICICI, SBI, IndusInd, etc.) |

For password-protected PDFs, enter the password in the upload form. The password is used only during parsing and is **not stored**.

After upload:

- Transactions are parsed and categorized
- Duplicates are detected across uploads
- Bank name is detected from statement content
- Dashboard and charts update automatically

## 6. Explore the app

| Page | URL | Purpose |
|------|-----|---------|
| Dashboard | `/dashboard` | Overview, charts, AI insights |
| Transactions | `/transactions` | Search and re-tag categories |
| Statements | `/statements` | Upload, download, delete files |
| AI Assistant | `/chat` | Ask savings and spending questions |
| Profile | `/profile` | Income, rent, EMI, savings goal |

**Tip:** Fill in your profile before using the AI assistant. It uses your income and fixed costs for personalized advice.

## 7. Local development (hot reload)

Run Postgres in Docker, then start backend and frontend separately.

```bash
# Terminal 1 — database
docker compose up postgres -d

# Terminal 2 — backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# Point DATABASE_URL to localhost:5432 if needed
uvicorn app.main:app --reload --port 8000

# Terminal 3 — frontend
cd frontend
npm install
npm run dev
```

## Troubleshooting

### Backend won't start — S3 errors

- Verify `S3_BUCKET_NAME` exists in your AWS account
- Run `aws s3 ls s3://your-bucket-name` to confirm access
- Check `AWS_REGION` matches the bucket region

### Upload succeeds but 0 transactions

- PDF may be password-protected — enter the password
- Try exporting CSV/Excel from your bank's net banking portal
- Check backend logs: `docker compose logs backend`

### Dashboard slow on first load

- AI insights call OpenAI on first visit (cached for ~10 minutes after)
- Dashboard data itself loads immediately; insights load in the background

### CORS errors in browser

- Ensure `CORS_ORIGINS` in `backend/.env` includes `http://localhost:3000`
- Restart backend after changing `.env`

### Database connection refused (local dev)

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/expense_tracker
```

Make sure the Postgres container is running: `docker compose up postgres -d`

### Clear all data

Go to **Statements** → **Clear all data** (with confirmation modal). This deletes all statements and transactions for your account.

## Next steps

- [API reference](API.md)
- [Architecture overview](ARCHITECTURE.md)
- [AWS deployment](../terraform/README.md)
