# Pushing to GitHub

Step-by-step guide to publish this project on GitHub for the first time.

## Before you push

1. **Verify secrets are not tracked**

```bash
git status
```

Make sure these files do **not** appear (they are gitignored):

- `backend/.env`
- `frontend/.env.local`
- `terraform/terraform.tfvars`

2. **Replace placeholder URLs**

Search the repo for `YOUR_USERNAME` and replace with your GitHub username in:

- `README.md`
- `docs/GETTING_STARTED.md`
- `CONTRIBUTING.md`

## Initialize and push

```bash
cd ai-expense-tracker

# Initialize git (skip if already a repo)
git init

# Stage all files
git add .

# First commit
git commit -m "Initial commit: FinAI Expense Tracker MVP"

# Create repo on GitHub (via website or CLI)
gh repo create ai-expense-tracker --public --source=. --remote=origin --push
```

Or manually:

```bash
git remote add origin https://github.com/rohit1204/ai-expense-tracker.git
git branch -M main
git push -u origin main
```

## Recommended GitHub repo settings

| Setting | Recommendation |
|---------|----------------|
| Description | `AI-powered expense tracker for Indian bank statements` |
| Topics | `nextjs`, `fastapi`, `openai`, `fintech`, `expense-tracker`, `postgresql` |
| Default branch | `main` |
| Visibility | Public (for portfolio) or Private |

## Optional: add a screenshot

After the app is running, take a screenshot of the dashboard and add it to the repo:

```bash
mkdir -p docs/images
# Add docs/images/dashboard.png
```

Then add to `README.md` near the top:

```markdown
![Dashboard](docs/images/dashboard.png)
```

## What gets published

| Included | Excluded (gitignored) |
|----------|----------------------|
| Source code | `.env` files |
| `sample-data/` | `node_modules/`, `.venv/` |
| `.env.example` files | `.next/`, build artifacts |
| Terraform configs | `terraform.tfvars`, `.tfstate` |
| Documentation | AWS credentials |

## Clone test

After pushing, verify a fresh clone works:

```bash
cd /tmp
git clone https://github.com/rohit1204/ai-expense-tracker.git
cd ai-expense-tracker
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
# Edit backend/.env with your keys
docker compose up --build
```

## Next steps

- Add a [GitHub Actions](https://docs.github.com/en/actions) CI workflow for `pytest` and `npm test`
- Enable Dependabot for dependency updates
- Add issue templates for bugs and feature requests
