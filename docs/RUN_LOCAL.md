## how to get the backend running 
1. Get to the path
2. activate .env the virtual env
3. run "uvicorn app.main:app --reload --workers 1 --host 127.0.0.1 --port 8000"

cd ~/acoustic-triage/backend && source .venv/Scripts/activate && uvicorn app.main:app --reload --workers 1 --host 127.0.0.1 --port 8000

## how tu run the front end
1. cd ~/acoustic-triage/dashboard
2. rm -rf .next
3. npm run typecheck
4. npm run lint
5. npm test -- --run
6. npm run build && npm run dev
