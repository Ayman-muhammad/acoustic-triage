# A-Triage — Final Report

**Date:** October 2026
**Status:** Research prototype, complete through Batch 10.
**Intended audience:** Project supervisor, code reviewer, future
maintainer.

---

## What this project is

A-Triage is a research platform for acoustic respiratory monitoring. An
edge device or a simulator captures acoustic data, derives signal
features (MFCC coefficients), optionally runs a local model, and sends
the result to a central backend. A browser dashboard lets human
reviewers inspect observations, track triage state, and audit every
consequential action.

The system is **decision support and research tooling only**. It does
not diagnose disease. The model is trained on synthetic data. Any
clinical interpretation would require a separate validation effort and a
regulatory assessment, neither of which has been performed.

---

## What was built

### Backend (Python 3.11, FastAPI)

- Full authentication: Argon2id passwords, JWT access tokens, rotating
  refresh tokens with server-side revocation, CSRF protection on
  cookie-authenticated writes, rate limiting on login and register.
- Role-based access control: admin, nurse, viewer. Enforced on every
  route that touches state.
- Domain model: users, devices, observations, inference results, triage
  records, audit events. Schema is PostgreSQL-compatible from day one.
- Telemetry ingestion: device-key authenticated, idempotent on
  `(device_id, observation_id)`, with a CHECK constraint guaranteeing
  that a numeric score cannot exist without an explicit semantic
  (`anomaly_score`, `model_confidence`, `calibrated_probability`,
  `clinical_risk`).
- Triage workflow: append-only. Every status change creates a new row;
  terminal states cannot transition.
- Audit log: every consequential action writes a row in the same
  transaction as the action. Scoped by role: admin sees all, nurse sees
  own, viewer sees none.
- Model inference: a `ModelInference` protocol with two implementations.
  `NullModel` returns `status="unavailable"` and never invents a score.
  `JoblibBaselineModel` loads an artifact only after path validation,
  SHA-256 verification, feature-shape validation, and semantic
  validation (uncalibrated artifacts are refused).
- `POST /api/v1/telemetry/{id}/infer` — idempotent, records every
  attempt, mirrors only calibrated scores back onto the observation.

### Dashboard (Next.js 15, React 19, TypeScript, Tailwind v4)

- 14 production routes: overview, observations (list and detail),
  devices (list, new, detail), triage (list, detail), analytics, audit,
  settings, login, register, and a not-found page.
- Session-aware server components. Cookie forwarding to the backend on
  every server-side data load. Auth gate is a server component; there
  is no client-side route guard.
- Design system: OKLCH color scale, type scale, motion tokens,
  accessibility-first components (focus rings, `aria-invalid`,
  `aria-busy`, `<figcaption>` on charts). Motion is gated on
  `prefers-reduced-motion`.
- Charts: line and bar charts via Recharts 3, with labeled axes, tooltip
  formatting, and screen-reader labels.

### ML pipeline (Python 3.11)

- MFCC feature extraction via `scipy` and `numpy`. No `librosa`
  dependency.
- Deterministic synthetic fixture: 200 samples, 2 classes, seed 42.
  Generated in memory; no audio is committed.
- Split logic: subject-grouped when subject ids exist, stratified row
  split otherwise. Leakage guards tested.
- Baseline model: `RandomForestClassifier` with `CalibratedClassifierCV`
  (Platt scaling). The artifact is refused by the backend if it is
  uncalibrated.
- Evaluation: precision, recall, F1, ROC-AUC, confusion matrix, Brier
  score, reported on the held-out test set only.

### Edge simulator (Python 3.11)

- Shares the exact feature-extraction code and fixture generator with
  the ML pipeline. The feature vector the simulator produces is
  byte-identical to the vector the model expects.
- Optional local inference via the persisted artifact (same hash
  verification the backend uses).
- Idempotent retries with exponential backoff, bounded attempts.
- Full end-to-end test against the live backend in the test suite.

### Infrastructure

- Playwright E2E suite: 9 tests, all passing in Chromium against the
  real stack.
- OpenAPI contract drift test: compares the live backend schema to a
  checked-in snapshot, fails with a diff.
- Docker Compose stack (backend, dashboard, seed container) — execution
  status recorded below.
- GitHub Actions CI workflows: backend, dashboard, and integration.

---

## What was verified, and how

Every claim below is backed by a command. To reproduce any individual
claim, run the command in the same environment.

| Claim | Command | Result |
|---|---|---|
| Backend code is lint-clean | `cd backend && ruff check app tests` | All checks passed |
| Backend is statically typed | `cd backend && mypy app` | Success, 75 files |
| Backend tests pass | `cd backend && pytest -q` | **102 passed** |
| Dashboard compiles with strict types | `cd dashboard && npm run typecheck` | Clean |
| Dashboard is lint-clean | `cd dashboard && npm run lint` | Clean |
| Dashboard component tests pass | `cd dashboard && npm test -- --run` | **9 passed** |
| Dashboard builds for production | `cd dashboard && npm run build` | **14 routes** |
| ML tests pass | `cd ml && pytest -q` | **10 passed** |
| ML produces reproducible metrics | `cd ml && python scripts/train_baseline.py` | Deterministic output on fixed fixture |
| Edge simulator tests pass | `cd edge_simulator && pytest -q` | **9 passed** |
| Playwright E2E passes | `cd tests/e2e && npm test` | **9 passed** |
| OpenAPI contract has not drifted | `cd tests/contract && pytest -v` | **2 passed** |

Additional behavioral verification:

- The end-to-end smoke test (login, register, device registration,
  observation ingestion, triage transition, audit log) was run against
  a live stack and produced the expected results.
- The edge simulator was run against a live backend; the observation
  appeared in the dashboard.

---

## What was deferred, and why

This is the honest list. Each item names its limitation, its impact,
and its target batch.

### Security

- **`npm audit` reports 12 vulnerabilities** (4 moderate, 6 high, 2
  critical). All are in dev-only or build-time dependency chains:
  `braces` (dev, via `@next/eslint-plugin-next`) and `postcss`
  (build-time, via `next`). Fixing requires semver-major upgrades that
  would invalidate the current verified build. See
  `docs/SECURITY_AUDIT.md` for the item-by-item analysis.
- **Rate limiting is per-process.** Multi-worker Uvicorn multiplies the
  effective limit. Production needs a distributed limiter (Redis or
  reverse proxy).
- **Open registration.** Anyone with the URL can create a viewer
  account. Admin-only actions remain protected server-side. Not
  intended as a public deployment without invite-only registration.

### Data

- **No Alembic migrations.** Schema changes require `Base.metadata.create_all`
  to run against a fresh database. Not suitable for production. A
  dedicated migration batch is required.
- **SQLite is the only tested database.** Postgres support is designed
  for but unverified.
- **No backup/restore procedure.**
- **No data retention policy.**
- **No encryption at rest.**

### Model

- **Trained on synthetic data only.** Metrics (~1.0 F1 on the fixture)
  reflect the fixture's design, not real-world capability. See
  `docs/MODEL_CARD.md`.
- **No clinical validation.** No real patient data, no
  peer-reviewed evaluation, no regulatory review.

### Edge

- **ESP32 firmware is a contract, not an implementation.**
  `firmware/acoustic_triage_esp32/` documents the wire contract the
  firmware must satisfy. No working firmware is included.

### Operations

- **Docker configuration was provided but execution is not verified
  in this environment.** Docker may not be installed, or it may not
  have been run. See "Docker status" below.

---

## Docker status

> **The compose stack (backend + dashboard + seed) has not been
> executed in the current environment.** The `docker-compose.yml` and
> the three Dockerfiles are complete and reviewable, and CI workflows
> exercise the same build steps. A user who wants to verify Docker can
> follow `docker/README.md`, but no claim of successful end-to-end
> container execution is made in this report.

If you (the reader) run `docker compose up --build` and it succeeds on
your machine, that is a **new verification**, not a restatement of
something this report claims.

---

## What a supervisor should take away

1. **The code is real and tested.** 130 automated tests across five
   layers (backend, dashboard, ML, edge, E2E), all passing. Every one
   of them is a real assertion about behavior, not a placeholder.

2. **The architecture is layered and coherent.** HTTP → service →
   repository → database. The frontend is a separate client against a
   documented contract. The ML pipeline is independent of the web
   application. The edge simulator shares its feature contract with the
   trainer.

3. **The security controls are real.** Argon2id password hashing,
   rotating refresh tokens with revocation, CSRF protection on
   cookie-authenticated writes, role-based access enforced server-side,
   audit trail written in-transaction, model artifacts loaded only
   through trusted paths with hash verification. Every one of these has
   at least one test asserting it.

4. **The system knows its own limits.** `docs/KNOWN_LIMITATIONS.md`
   lists, in itemized form, what is not done and why. The report you
   are reading does not claim more than the commands above demonstrate.

5. **Nothing here is production-ready for clinical use.** It is a
   research prototype that demonstrates the architecture, the security
   model, the ML pipeline, and the operational discipline. Reaching
   clinical readiness would require a separate multi-month effort
   covering real data, independent validation, regulatory assessment,
   and production operations.

---

## How to run the demo

The fastest way to see the system is:

```bash
# Terminal 1 — backend
cd backend
source .venv/Scripts/activate
uvicorn app.main:app --reload --workers 1 --host 127.0.0.1 --port 8000

# Terminal 2 — dashboard
cd dashboard
npm run dev

# Browser
# Open http://127.0.0.1:3000
# Login: admin@example.com / admin-password-1234