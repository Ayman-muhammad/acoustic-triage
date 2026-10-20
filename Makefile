
.PHONY: backend-install backend-test backend-lint dashboard-install dashboard-check tree

backend-install:
	cd backend && python -m pip install -e ".[dev]"

backend-test:
	cd backend && python -m pytest

backend-lint:
	cd backend && ruff check app tests

dashboard-install:
	cd dashboard && npm install

dashboard-check:
	cd dashboard && npm run typecheck && npm run lint

tree:
	find . -type d -not -path "*/.git*" | sort

