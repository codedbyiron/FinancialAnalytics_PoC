# Pushing to GitHub

Step-by-step guide to publish this project on GitHub — **no GitHub CLI (`gh`) required**.

## Before you push

1. **Verify secrets are not tracked**

```bash
git status
```

Make sure these files do **not** appear (they are gitignored):

- `backend/.env`
- `frontend/.env.local`
- `terraform/terraform.tfvars`

2. **Replace placeholder URLs** (if any remain)

Search the repo for `YOUR_USERNAME` and replace with your GitHub username in:

- `README.md`
- `docs/GETTING_STARTED.md`
- `CONTRIBUTING.md`

3. **Fix nested frontend repo** (only if `frontend` shows as a submodule)

If `git status` shows `modified: frontend (modified content)` instead of individual files, run:

```bash
git rm --cached frontend
rm -rf frontend/.git
git add frontend
```

This removes the separate git repo inside `frontend/` so all source files are tracked correctly.

## Step 1 — Create the repo on GitHub (website)

1. Go to [github.com/new](https://github.com/new)
2. Repository name: `ai-expense-tracker`
3. Choose **Public** or **Private**
4. Do **not** add README, .gitignore, or license (you already have them)
5. Click **Create repository**

## Step 2 — Commit and push (terminal)

```bash
cd "/Users/rohitahuja/Work/Personal projects/AI Expense tracker"

# Stage everything
git add .

# Commit (skip if already committed and nothing changed)
git commit -m "Initial commit: FinAI Expense Tracker MVP"

# Link to your GitHub repo (replace with your username)
git remote add origin https://github.com/rohit1204/ai-expense-tracker.git

# If remote already exists, update it instead:
# git remote set-url origin https://github.com/rohit1204/ai-expense-tracker.git

git branch -M main
git push -u origin main
```

GitHub will prompt for your username and password. For password, use a **Personal Access Token** (not your account password):

1. GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)**
2. Generate token with `repo` scope
3. Paste the token when git asks for a password

### Alternative: SSH (no token each time)

```bash
git remote set-url origin git@github.com:rohit1204/ai-expense-tracker.git
git push -u origin main
```

Requires [SSH keys set up on GitHub](https://docs.github.com/en/authentication/connecting-to-github-with-ssh).

## Optional: install GitHub CLI later

```bash
brew install gh
gh auth login
gh repo create ai-expense-tracker --public --source=. --remote=origin --push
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
