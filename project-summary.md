# A-Triage — Platform Operations Guide

One Markdown file. Copy it to `docs/OPERATIONS.md` in the repository. It explains every operation the platform supports today, who can do it, and what it does. Summary-level, bullet form.

---

# A-Triage Operations Guide

**What A-Triage is.** A research platform for acoustic respiratory monitoring. An edge device captures audio, derives features, produces a score, and sends the result to a central backend. A browser dashboard lets human reviewers inspect observations, track triage state, and audit every consequential action. The system is **decision support and research tooling only**. It does not diagnose disease and does not replace a clinician.

**Roles in the system.**

- **Admin** — full access; can manage users, register and revoke devices, and drive triage.
- **Nurse** — can view observations, manage devices, drive triage, and see own audit trail.
- **Viewer** — read-only. Cannot register or revoke devices, cannot drive triage, sees no audit events.
- **Device** — an edge device identity, authenticated by API key. Separate from human users. Can only ingest telemetry.

---

## 1. Account operations

### 1.1 Self-serve registration

- **Who:** anyone with the URL.
- **Where:** `/register`.
- **What it does:** creates a new account with the `viewer` role. Password must be at least 12 characters. Email must be unique. Rate limited to 3 attempts per IP per 15 minutes.
- **What it cannot do:** the client cannot choose a role. New accounts are always `viewer`. Promotion to `nurse` or `admin` requires an existing admin.
- **Where it is recorded:** an audit event `auth.register.success` is written.

### 1.2 Login

- **Who:** any active account.
- **Where:** `/login` or `POST /api/v1/auth/login`.
- **What it does:** verifies credentials, issues three cookies (`access_token`, `refresh_token`, `csrf_token`), sets the session, redirects the browser to `/overview`.
- **Rate limit:** 5 failed attempts per email + IP per 5 minutes.
- **What is recorded:** every login attempt writes `auth.login.success` or `auth.login.failure`. Rate-limited attempts write `auth.login.locked`.

### 1.3 Logout

- **Who:** any authenticated user.
- **Where:** the "Sign out" button in the header, or `POST /api/v1/auth/logout`.
- **What it does:** revokes the current refresh token, clears all session cookies, redirects to `/login`.
- **What is recorded:** `auth.logout`.

### 1.4 Session refresh

- **Who:** any session whose access token is near expiry.
- **Where:** `POST /api/v1/auth/refresh` (called automatically by the frontend when needed).
- **What it does:** rotates the refresh token, issues a new access token, sets new cookies.
- **What is recorded:** `auth.refresh.success`. Presenting an already-revoked refresh token writes `auth.refresh.replay` and revokes every active token for that user.

### 1.5 Admin user management

- **Who:** admin only.
- **Where:** `GET /api/v1/users`, `POST /api/v1/users`, `PATCH /api/v1/users/{id}`.
- **What it does:** list users, create users with any role, update role, name, or active status.
- **What is recorded:** `user.created`, `user.updated`, `user.deactivated`.

---

## 2. Device operations

### 2.1 Register a device

- **Who:** admin only.
- **Where:** `/devices/new` or `POST /api/v1/devices`.
- **What it does:** creates a device record with a server-generated `device_id` and a one-time API key. Returns the plaintext key **exactly once**. Only the SHA-256 hash is stored.
- **What is recorded:** `device.registered`.
- **Critical note:** if the key is lost, it cannot be recovered. Revoke the device and register a new one.

### 2.2 List devices

- **Who:** admin or nurse.
- **Where:** `/devices` or `GET /api/v1/devices`.
- **What it does:** returns every registered device with name, `device_id`, firmware version, last-seen time, and active status.

### 2.3 Device detail

- **Who:** admin or nurse.
- **Where:** `/devices/{id}` or `GET /api/v1/devices/{id}`.
- **What it does:** shows device metadata and, for admins, a "Revoke device" action.

### 2.4 Update a device

- **Who:** admin only.
- **Where:** `PATCH /api/v1/devices/{id}`.
- **What it does:** updates name or firmware version.
- **What is recorded:** `device.updated`.

### 2.5 Revoke a device

- **Who:** admin only.
- **Where:** `/devices/{id}` revoke button, or `POST /api/v1/devices/{id}/revoke`.
- **What it does:** sets `is_active = false`. The device's API key immediately stops authenticating. Observations already recorded remain in the database.
- **What is recorded:** `device.revoked`.
- **What cannot be undone:** revoking a device is permanent. There is no un-revoke.

---

## 3. Telemetry operations

### 3.1 Ingest an observation

- **Who:** an authenticated device (via `X-Device-Key` header).
- **Where:** `POST /api/v1/telemetry`.
- **What it does:** accepts one observation record with a device-supplied `observation_id`, a timestamp, an optional quality state, an optional feature vector, and optionally a model id, model version, score, and score semantic.
- **Idempotency:** the `(device_id, observation_id)` pair is unique. A retried payload returns the existing record with **HTTP 200** instead of creating a duplicate.
- **Score rule:** a numeric score must be accompanied by a `score_semantic` (`anomaly_score`, `model_confidence`, `calibrated_probability`, or `clinical_risk`). A bare number without a semantic is rejected at the schema layer with **HTTP 422**.
- **Device identity:** always derived from the authenticated key, never trusted from the payload.
- **What is recorded:** `telemetry.ingested` on insert, `telemetry.duplicate` on replay.

### 3.2 List observations

- **Who:** any authenticated user.
- **Where:** `/observations` or `GET /api/v1/observations`.
- **What it does:** returns observations in reverse chronological order using cursor pagination. Cursor is opaque and stable across requests. Filterable by `device_pk` and `since`.
- **What it does not do:** it does not show clinical interpretation. It shows what was recorded, not what it means.

### 3.3 Observation detail

- **Who:** any authenticated user.
- **Where:** `/observations/{id}` or `GET /api/v1/observations/{id}`.
- **What it does:** shows metadata, derived features, model provenance, inference output, and the latest triage status.

---

## 4. Triage workflow

### 4.1 Enqueue an observation for review

- **Who:** admin or nurse.
- **Where:** `POST /api/v1/triage`.
- **What it does:** creates a triage record in `pending` state for an observation. A note can be attached.
- **What is recorded:** `triage.enqueued`.

### 4.2 Transition a triage record

- **Who:** admin or nurse.
- **Where:** `/triage/{id}` form, or `POST /api/v1/triage/observation/{observation_pk}/transition`.
- **What it does:** appends a new triage record with the requested status. The current state is the newest record for that observation.
- **Allowed transitions:**
  - `pending` → `in_review`, `reviewed`, `escalated`, `dismissed`
  - `in_review` → `reviewed`, `escalated`, `dismissed`
  - Terminal states (`reviewed`, `escalated`, `dismissed`) cannot transition further.
- **What is recorded:** `triage.transitioned`.

### 4.3 View the triage queue and history

- **Who:** admin or nurse.
- **Where:** `/triage` list, `/triage/{id}` detail, `GET /api/v1/triage/observation/{observation_pk}` for full history.
- **What it does:** shows every triage record in the current page and the full append-only history for a single observation. No state can be silently rewritten.

---

## 5. Analytics and audit

### 5.1 Observation volume and quality distribution

- **Who:** any authenticated user.
- **Where:** `/analytics`.
- **What it does:** shows a bar chart of observations per hour and a breakdown of quality state across the loaded observations. Every chart has labeled axes, a `<figcaption>`, and a screen-reader description.
- **What it does not do:** no predictive analytics, no invented correlations, no extrapolation. If there is no data, an explicit empty state is shown, not a fake chart.

### 5.2 Audit log

- **Who:** role-scoped. Admin sees all events. Nurse sees only their own actions. Viewer sees nothing.
- **Where:** `/audit` or `GET /api/v1/audit`.
- **What it does:** shows every consequential action with timestamp, action identifier, outcome, target, and request id.
- **What is recorded:** every login, logout, registration, refresh, device event, telemetry ingestion, triage transition, and user change.

---

## 6. Settings and session

### 6.1 Account and configuration info

- **Who:** any authenticated user.
- **Where:** `/settings`.
- **What it does:** shows the current user, role, and API base URL. No secrets are ever displayed.

### 6.2 Session handling

- **Who:** all authenticated users.
- **What the browser does:** the access token and refresh token are stored only in `HttpOnly` cookies. They are never readable by JavaScript. The CSRF token is a non-HttpOnly cookie, read by the dashboard and echoed in the `X-CSRF-Token` header on every state-changing request.
- **What the dashboard does:** every server-side data load forwards the incoming cookie header to the backend. The backend is the only authority on session validity.
- **Session expiry:** access token lasts 15 minutes; refresh token lasts 7 days and rotates on every refresh.

---

## 7. System-level operations

### 7.1 Health and readiness

- **Who:** any operator or orchestrator.
- **Where:** `GET /api/v1/health` (liveness), `GET /api/v1/ready` (readiness, touches the database).
- **What it does:** confirms the service is alive and the database is reachable. `/ready` returns HTTP 503 when the database is unreachable.

### 7.2 First admin bootstrap

- **Who:** the operator, once, at initial deployment.
- **Where:** `python scripts/seed_admin.py --email <email> --name "<name>"`.
- **What it does:** creates the first admin account. Reads the password from `ADMIN_PASSWORD` or prompts interactively. Idempotent: if the email already exists, no change is made.

### 7.3 Schema initialization

- **Who:** the operator, once, at initial deployment.
- **Where:** `python scripts/init_db.py`.
- **What it does:** creates every table. Idempotent: safe to run repeatedly.

---

## 8. Design and security guarantees

### 8.1 What the system guarantees

- **No silent data loss.** Every state-changing action writes an audit event in the same transaction.
- **No privilege escalation via the frontend.** Roles are enforced server-side. The UI hiding a button is cosmetic.
- **No credential exposure in URLs.** Forms submit with `method="post"`; credentials are sent in the request body.
- **No JWT in JavaScript.** Access and refresh tokens are `HttpOnly`. Only the CSRF token is JS-readable, and it protects nothing on its own.
- **No arbitrary model loading.** Model artifacts are loaded only from a trusted directory and verified before use.
- **No SQLite in production.** The application is designed for Postgres and refuses to start with SQLite when `APP_ENV=production`.

### 8.2 What the system does **not** guarantee

- **Clinical validity.** Every score is a research measurement. The platform does not diagnose disease.
- **Public deployment security.** Open registration creates `viewer` accounts for anyone with the URL. Admin-only actions remain protected, but the intent is a research/demo deployment, not a public service.
- **Availability.** No HA, no DR plan, no observability beyond structured logs and health endpoints. These are Batch 10 deliverables.
- **Regulatory compliance.** No HIPAA, GDPR, or ISO claim is made. Compliance requires a real assessment, not a code change.

---

## 9. Typical user journeys

### Journey A — A supervisor wants to try the platform

1. Open `/register`, create an account with a 12+ character password.
2. Log in.
3. Overview, observations, analytics, and settings are visible. Devices and triage are hidden because the account is `viewer`.

### Journey B — An engineer provisions a device

1. An admin logs in.
2. Opens `/devices/new`, fills in a name, submits.
3. Copies the one-time API key and writes it into the device's configuration.
4. The device begins sending observations via `POST /api/v1/telemetry`.
5. Observations appear in `/observations` and `/overview`.

### Journey C — A nurse reviews an observation

1. Log in as `nurse` or `admin`.
2. Open `/observations`, click into a specific observation.
3. Note the model score and quality state.
4. From the command line or a future UI (Batch 6+), enqueue a triage record.
5. Open `/triage`, view the queue, click into the record.
6. Transition the status through `in_review` → `reviewed` (or `escalated`).
7. Every step is written to the audit log.

### Journey D — An admin revokes a device

1. Open `/devices`, click into the device.
2. Click "Revoke device" and confirm.
3. The device's key stops authenticating immediately.
4. The revocation is recorded in the audit log.

---

## 10. Key points for the supervisor

- **The system is a research prototype.** Every clinical-related output must be labeled as a score or anomaly indicator, never as a diagnosis.
- **Every action is auditable.** If a question arises about who did what, the audit log answers it, subject to role-scoped visibility.
- **Authentication and authorization are enforced server-side.** The dashboard is a client; hiding a screen does not grant access, and showing one does not either.
- **The design is deliberately restrained.** Colors, motion, and typography follow a documented design system (`docs/DESIGN_SYSTEM.md`). There is no decoration that does not serve function.
- **The backend is production-shaped but the deployment is not yet.** Batches 7–10 add the ML pipeline, edge simulator, end-to-end tests, CI, and deployment documentation. Until those land, "runs locally" is the accurate claim.