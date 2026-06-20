# Frontend

Next.js 16 app for FinAI Expense Tracker.

See the [root README](../README.md) for full project setup. This file covers frontend-specific development.

## Quick start

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000. The API must be running at `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build |
| `npm run start` | Serve production build |
| `npm run lint` | ESLint |
| `npm test` | Jest tests |

## Pages

| Route | File | Description |
|-------|------|-------------|
| `/dashboard` | `app/dashboard/page.tsx` | Charts, overview, AI insights |
| `/transactions` | `app/transactions/page.tsx` | Search and category tagging |
| `/statements` | `app/statements/page.tsx` | Upload and manage statements |
| `/chat` | `app/chat/page.tsx` | AI financial assistant |
| `/profile` | `app/profile/page.tsx` | User financial profile |
| `/login`, `/signup` | `app/login/`, `app/signup/` | Authentication |

## Key directories

```
frontend/
├── app/              # Pages and global styles
├── components/       # Reusable UI components
├── charts/           # Recharts chart components
├── hooks/            # useAuth, useTheme
├── services/api.ts   # Backend API client
└── lib/              # Categories, validation, cache helpers
```

## Environment

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Design system

Global styles live in `app/globals.css`:

- `surface` / `surface-gradient` — card containers
- `icon-chip` — gradient icon backgrounds
- `dot-grid` — subtle background pattern
- Dark mode via `useTheme` + `ThemeToggle`

Match existing patterns when adding new pages.

## Docker

The frontend Dockerfile builds a standalone Next.js output. Built via root `docker-compose.yml`:

```bash
docker compose up --build frontend
```

## Docs

- [Getting started](../docs/GETTING_STARTED.md)
- [API reference](../docs/API.md)
- [Architecture](../docs/ARCHITECTURE.md)
