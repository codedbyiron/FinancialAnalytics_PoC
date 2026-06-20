# FinAI Expense Tracker

AI-powered personal finance app for Indian bank statements. Upload PDF, CSV, or Excel statements, get automatic categorization, spending dashboards, and a RAG-based financial assistant.

Built as a full-stack MVP with Docker, PostgreSQL, AWS S3, and OpenAI.

---

## Features

| Area | What it does |
|------|----------------|
| **Statement upload** | PDF (password-protected supported), CSV, Excel — stored privately in S3 |
| **Bank parsing** | HDFC, ICICI, SBI, IndusInd, and generic column-based formats |
| **Categorization** | Rule-based + OpenAI; manual category tagging on any transaction |
| **Dashboard** | Income, expenses, savings, monthly trends, category breakdown |
| **AI assistant** | Chat grounded in your real transactions + profile context |
| **AI insights** | Spending summary, top categories, savings tips (cached for fast loads) |
| **Profile** | Name, DOB, income, rent, EMI, savings goal — improves AI advice |
| **Transactions** | Search, filter, and re-tag categories |
| **Merchant memory** | Tag once (e.g. Swiggy → Food); future uploads auto-categorize |

---

## Architecture

```mermaid
flowchart TB
    subgraph client [Client]
        Browser[Next.js App]
    end

    subgraph api [Backend]
        FastAPI[FastAPI API]
        Parser[Statement Parser]
        AI[AI Layer]
    end

    subgraph data [Data & Services]
        PG[(PostgreSQL)]
        S3[AWS S3]
        OAI[OpenAI API]
    end

    Browser --> FastAPI
    FastAPI --> PG
    FastAPI --> S3
    FastAPI --> Parser
    FastAPI --> AI
    AI --> OAI
    AI --> PG
```

---

## Tech stack

| Layer | Stack |
|-------|-------|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS, Recharts |
| Backend | FastAPI, SQLAlchemy, Pydantic, JWT + bcrypt |
| Database | PostgreSQL 16 |
| Storage | AWS S3 (private bucket, signed downloads) |
| AI | OpenAI (`gpt-4o-mini` by default) with RAG over transactions |
| Deploy | Docker Compose (local), Terraform + ECS Fargate (AWS) |

---

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- [Node.js 20+](https://nodejs.org/) (for local frontend dev)
- [Python 3.12+](https://www.python.org/) (for local backend dev)
- AWS account with S3 bucket (or use `aws configure` credentials)
- OpenAI API key (optional — rule-based categorization works without it)

---

## Quick start (Docker)

**1. Clone and configure**

```bash
git clone https://github.com/rohit1204/ai-expense-tracker.git
cd ai-expense-tracker

cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

**2. Edit `backend/.env`**

| Variable | Required | Notes |
|----------|----------|-------|
| `JWT_SECRET_KEY` | Yes | Use a long random string in production |
| `S3_BUCKET_NAME` | Yes | Your private S3 bucket name |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | Or use `aws configure` | Leave empty to use `~/.aws/credentials` |
| `OPENAI_API_KEY` | Optional | Enables AI chat, insights, and smarter categorization |

**3. Start services**

```bash
docker compose up --build
```

Or use the helper script:

```bash
chmod +x local-start.sh
./local-start.sh
```

**4. Open the app**

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| API docs (Swagger) | http://localhost:8000/docs |
| Health check | http://localhost:8000/health |

**5. Try sample data**

1. Sign up at http://localhost:3000/signup
2. Go to **Statements** → upload `sample-data/sample-statement.csv`
3. Open **Dashboard** to see charts and AI insights
4. Go to **Transactions** to review or fix categories
5. Fill in **Profile** for better AI advice

---

## Local development (without Docker)

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Set DATABASE_URL to your local Postgres if not using Docker
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

### Database only (Docker)

```bash
docker compose up postgres -d
```

---

## Project structure

```
ai-expense-tracker/
├── backend/
│   ├── app/
│   │   ├── api/routes/      # REST endpoints
│   │   ├── ai/              # Categorization, chat, insights
│   │   ├── auth/            # JWT + password hashing
│   │   ├── constants/       # Shared category list
│   │   ├── models/          # SQLAlchemy models
│   │   ├── repositories/    # Data access layer
│   │   ├── services/        # Parser, statements, dashboard
│   │   ├── storage/         # S3 integration
│   │   └── utils/           # Bank detection, serializers
│   └── tests/
├── frontend/
│   ├── app/                 # Next.js pages (dashboard, chat, etc.)
│   ├── components/
│   ├── charts/
│   ├── hooks/
│   └── services/api.ts      # API client
├── docs/                    # Detailed documentation
├── infrastructure/          # ECS reference configs
├── sample-data/             # Sample CSV for testing
├── terraform/               # AWS infrastructure
└── docker-compose.yml
```

---

## API overview

Full reference: [docs/API.md](docs/API.md)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/signup` | — | Register |
| POST | `/api/auth/login` | — | Login (returns JWT) |
| GET | `/api/auth/me` | JWT | Current user |
| GET/PATCH | `/api/profile` | JWT | User profile |
| POST | `/api/statements/upload` | JWT | Upload statement |
| GET | `/api/statements` | JWT | List statements |
| DELETE | `/api/statements/{id}` | JWT | Delete one statement |
| DELETE | `/api/statements/all` | JWT | Clear all data |
| GET | `/api/transactions` | JWT | List/search transactions |
| PATCH | `/api/transactions/{id}` | JWT | Update category |
| GET | `/api/dashboard` | JWT | Dashboard analytics |
| POST | `/api/ai/insights` | JWT | AI spending insights |
| POST | `/api/ai/chat` | JWT | AI financial assistant |

Interactive docs: http://localhost:8000/docs

---

## Environment variables

See `backend/.env.example` and `frontend/.env.example` for the full list.

**Backend highlights**

```env
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/expense_tracker
JWT_SECRET_KEY=change-me-in-production
S3_BUCKET_NAME=your-bucket-name
OPENAI_API_KEY=sk-...
CORS_ORIGINS=http://localhost:3000
MAX_UPLOAD_SIZE_MB=10
```

**Frontend**

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## Testing

```bash
# Backend
cd backend && pytest

# Frontend
cd frontend && npm test
```

---

## Deployment

| Guide | Description |
|-------|-------------|
| [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md) | Detailed local setup, troubleshooting |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design and data flow |
| [terraform/README.md](terraform/README.md) | AWS deployment with Terraform + ECS |

Production checklist:

- [ ] Set strong `JWT_SECRET_KEY`
- [ ] Restrict `CORS_ORIGINS` to your domain
- [ ] S3 bucket with public access blocked
- [ ] Use AWS Secrets Manager (`USE_AWS_SECRETS=true`)
- [ ] Set `ENVIRONMENT=production`

---

## Security

- Passwords hashed with bcrypt
- JWT-based authentication on all user endpoints
- Per-user data isolation in queries
- Bank statements stored in a private S3 bucket
- Downloads proxied through authenticated API (no public URLs)
- PDF passwords are used only during parsing — never stored
- Input validation on uploads (size, type)

**Never commit** `.env`, `.env.local`, or `terraform.tfvars`. They are gitignored.

---

## Documentation

| Doc | Contents |
|-----|----------|
| [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md) | Step-by-step setup and first run |
| [docs/API.md](docs/API.md) | REST API reference |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture and design decisions |
| [docs/GITHUB.md](docs/GITHUB.md) | First-time GitHub push guide |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to contribute |
| [terraform/README.md](terraform/README.md) | AWS infrastructure guide |

---

## Roadmap

- [x] Landing page and onboarding wizard
- [x] Export transactions to CSV
- [x] Toast notifications for key actions
- [x] Privacy policy and terms pages
- [x] Forgot password flow
- [ ] Category budgets and alerts
- [x] Merchant rules (learn from manual tags)

---

## License

MIT — see [LICENSE](LICENSE).

---

## Author

Built by [Rohit Ahuja](https://github.com/rohit1204) as a personal finance MVP.

If this project helps you, consider giving it a star on GitHub.
