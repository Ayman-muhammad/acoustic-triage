# Backend scripts

Operational scripts. All are safe to run repeatedly unless stated
otherwise.

## `init_db.py`

Creates the database schema. Idempotent.

```bash
cd backend
source .venv/Scripts/activate
python scripts/init_db.py