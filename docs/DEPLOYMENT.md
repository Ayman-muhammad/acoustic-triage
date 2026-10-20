# Deployment

This document describes the two deployment topologies that have been
built and tested for this project. It does not describe a production
deployment — see "What production would require" at the end.

## Topology 1 — Local-only (recommended for the supervisor demo)

Two processes on one machine, SQLite for storage. This is exactly the
setup used to verify every batch of this project.

### Requirements

- Python 3.11 or newer
- Node.js 22 or newer
- Git Bash on Windows (or any POSIX shell)

### Start the backend

```bash
cd backend
python -m venv .venv
source .venv/Scripts/activate        # Windows Git Bash
# source .venv/bin/activate          # Linux/macOS

python -m pip install --upgrade pip
python -m pip install --timeout 120 --retries 5 -e ".[dev,ml]"

cp .env.example .env
python -c "from app.core.config import generate_secret_key; print(generate_secret_key())"
# Paste the printed value into SECRET_KEY= inside .env

python scripts/init_db.py
ADMIN_PASSWORD="admin-password-1234" \
  python scripts/seed_admin.py --email admin@example.com --name "Admin"

uvicorn app.main:app --reload --workers 1 --host 127.0.0.1 --port 8000