
# Architecture

The project is a modular monorepo.

- Dashboard: presentation and browser interactions.
- Backend: HTTP/WebSocket API, domain services and persistence.
- ML: offline dataset processing, training and evaluation.
- Edge simulator: local inference and device telemetry transport.
- Firmware: independent hardware implementation.

Dependency direction:
routers -> services -> repositories -> database.

Services do not import FastAPI. Repositories do not import API schemas.
Training and edge inference are separate execution workloads.

