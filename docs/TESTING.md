## End-to-end (Playwright)

Playwright drives the live backend and live dashboard. The backend's
production rate limits (5 logins / 5 min, 3 registrations / 15 min) will
block the suite because it registers accounts during the run. To keep
the suite deterministic, start the **E2E backend** with elevated limits:

```bash
cd backend
source .venv/Scripts/activate

# Elevated limits for the E2E run only. Do NOT use these in production.
export LOGIN_RATE_LIMIT_ATTEMPTS=1000
export REGISTER_RATE_LIMIT_ATTEMPTS=1000

uvicorn app.main:app --reload --workers 1 --host 127.0.0.1 --port 8000