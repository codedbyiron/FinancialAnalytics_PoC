#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo "Starting FinAI Expense Tracker..."
docker compose up --build -d backend frontend

echo ""
echo "Services:"
echo "  Frontend  → http://localhost:3000"
echo "  API docs  → http://localhost:8000/docs"
echo ""
echo "View logs: docker compose logs -f backend"
