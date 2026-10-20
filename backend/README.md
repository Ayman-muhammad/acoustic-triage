# A-Triage Backend

FastAPI service for the acoustic-triage research platform.

## Local development

```bash
cd backend
python -m venv .venv
source .venv/Scripts/activate       # Git Bash on Windows
python -m pip install --upgrade pip
python -m pip install -e ".[dev]"

cp .env.example .env
python -c "from app.core.config import generate_secret_key; print(generate_secret_key())"
# Paste the printed value into SECRET_KEY in .env

ruff check app tests
mypy app
pytest -q

uvicorn app.main:app --reload --workers 1 --host 127.0.0.1 --port 8000
```

Endpoints in this batch:

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/v1/health` | Liveness probe |
| GET | `/api/v1/ready` | Readiness probe (checks DB) |
| GET | `/docs` | OpenAPI UI (non-production only) |

## Notes

- SQLite is used for local development. It is single-writer. Run Uvicorn with `--workers 1`. Production must use PostgreSQL.
- All errors are returned in the shared envelope: `{"error": {"code", "message", "request_id", "details?"}}`.
- Every response carries an `X-Request-ID` header.