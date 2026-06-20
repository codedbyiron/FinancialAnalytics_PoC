# Contributing

Thanks for your interest in contributing to FinAI Expense Tracker.

## Getting started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/rohit1204/ai-expense-tracker.git`
3. Follow [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md) to run locally
4. Create a branch: `git checkout -b feature/your-feature-name`

## Development workflow

```bash
# Start full stack
docker compose up --build

# Or run tests only
cd backend && pytest
cd frontend && npm test && npm run lint
```

## Code style

### Backend (Python)

- Follow existing patterns: routes → services → repositories
- Use type hints and Pydantic schemas for API contracts
- Add tests in `backend/tests/` for new behavior
- Run `pytest` before submitting

### Frontend (TypeScript)

- Use existing components and design tokens (`surface`, `surface-gradient`, etc.)
- Keep API calls in `frontend/services/api.ts`
- Match naming conventions in surrounding files
- Run `npm run lint` before submitting

## What to work on

Good first issues:

- Parser improvements for new bank statement formats
- UI polish and mobile responsiveness
- Export transactions to CSV
- Category budgets
- Test coverage for profile and transaction APIs

Check the [roadmap in README.md](README.md#roadmap) for planned features.

## Pull request guidelines

1. **One feature per PR** — keep changes focused
2. **Describe what and why** — include screenshots for UI changes
3. **Don't commit secrets** — never include `.env`, API keys, or `terraform.tfvars`
4. **Tests** — add or update tests when changing behavior
5. **Docs** — update README or `docs/` if you add endpoints or change setup steps

### PR title examples

- `feat: add CSV export for transactions`
- `fix: parse IndusInd PDF with missing debit column`
- `docs: update API reference for profile endpoint`

## Reporting bugs

Open a GitHub issue with:

- Steps to reproduce
- Expected vs actual behavior
- Bank name and file format (PDF/CSV) if parser-related
- Relevant logs (`docker compose logs backend`)

**Do not** attach real bank statements or passwords in issues.

## Security issues

If you find a security vulnerability, please report it privately rather than opening a public issue.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
