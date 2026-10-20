
# Security Baseline

- Never commit real secrets or credentials.
- Validate environment configuration at startup.
- Hash passwords with a supported password-hashing implementation.
- Enforce roles on the server, not merely in the UI.
- Authenticate edge devices independently from human users.
- Apply restrictive CORS and an explicit CSRF strategy.
- Protect state-changing operations and audit consequential actions.
- Never log passwords, tokens or sensitive audio.
- Use HTTPS outside trusted local development.
- Document credential rotation and device revocation.


---

### FILE: docs/SECURITY_AUDIT.md

```markdown
# Security Audit

This document records every security-relevant decision made in this
project. Each item states what was checked, what was found, and what was
done about it. If the answer is "deferred", the deferral is explicit and
the target batch is named.

## Authentication

| Item | Finding | Status |
|---|---|---|
| Password hashing | Argon2id via `pwdlib`. Verified by tests in `backend/tests/unit/test_security.py`. | **OK** |
| Access token | Short-lived HS256 JWT, `type=access` enforced, subject extraction validated. | **OK** |
| Refresh token | Opaque, SHA-256 hashed at rest, rotated on every refresh, replay revokes all tokens for the user. Tests in `test_auth.py::test_refresh_rotates_tokens`. | **OK** |
| Session cookies | `HttpOnly`, `SameSite=Lax`, `Secure` in production (enforced by `Settings` when `APP_ENV=production`). | **OK** |
| CSRF | Double-submit cookie on cookie-authenticated state changes. Login exempt (no session to protect). Device-key and bearer bypass. Tests in `test_csrf.py`. | **OK** |
| Brute-force login | 5 failed attempts per email+IP per 5 minutes. Per-process. | **Partial** — see Rate Limiting below |
| User enumeration | Login returns the same error for unknown email and wrong password. Verified by `test_login_rejects_unknown_email`. | **OK** |

## Authorization

| Item | Finding | Status |
|---|---|---|
| Role enforcement | Every route that requires a role enforces it server-side via dependency injection. | **OK** |
| Object-level authorization | Observations and triage records are visible to any authenticated user; write actions are role-gated. No user-scoped ownership model exists. | **By design** — the platform is not multi-tenant |
| Audit log scoping | Admin sees all; nurse sees own; viewer sees none. Enforced in `AuditService.list_for`. | **OK** |

## Rate limiting

| Item | Finding | Status |
|---|---|---|
| Login limiter | In-process token bucket, 5 attempts / 5 min. | **Partial** — per-process, multiplied by worker count |
| Register limiter | In-process token bucket, 3 attempts / 15 min. | **Partial** — same |
| Distributed limiter | Not implemented. Redis or a reverse proxy would be required. | **Deferred to a post-project batch** — documented in `docs/KNOWN_LIMITATIONS.md` |
| Rate limits configurable | Yes, via `LOGIN_RATE_LIMIT_ATTEMPTS` and `REGISTER_RATE_LIMIT_ATTEMPTS` env vars. | **OK** |

## Data at rest

| Item | Finding | Status |
|---|---|---|
| Database encryption | Not implemented. SQLite is plaintext. Postgres would rely on the deployment. | **Deferred** — documented |
| Secrets at rest | `.env` is not committed (verified via `git check-ignore`). No secret is committed. | **OK** |
| PII handling | The system stores user email and full name; no patient PII is stored (there is no patient model). If a patient model is added, `docs/DATA_GOVERNANCE.md` must be updated first. | **OK** for current scope |

## Model artifacts

| Item | Finding | Status |
|---|---|---|
| Artifact trust | Only files under `MODEL_ARTIFACT_DIR` are loadable. Symlinks that escape the directory are rejected. | **OK** |
| Artifact integrity | `.sha256` sidecar required. Mismatch refuses to load. | **OK** |
| Model semantic | Uncalibrated artifacts are refused at load. `score_semantic` must be `calibrated_probability`. | **OK** |
| Arbitrary pickle load | Joblib.load is only called on artifacts that have passed path + hash validation. No user-supplied path is ever loaded. | **OK** |

## Application-level

| Item | Finding | Status |
|---|---|---|
| SQL injection | All queries use SQLAlchemy ORM or parameterized statements. No f-string SQL. | **OK** |
| XSS | React escapes all rendered content by default. `dangerouslySetInnerHTML` is not used anywhere. | **OK** |
| CSRF | See Authentication above. | **OK** |
| CORS | Configured to a specific origin list. Wildcard rejected in production. | **OK** |
| Server-side error leakage | All errors return the shared envelope. Tracebacks go to logs, not to clients. | **OK** |
| Request size | `MAX_INGEST_BYTES=256KB` enforced at the schema layer. | **OK** |
| Log redaction | `_SAFE_EXTRA_KEYS` whitelist in `logging.py`. Request bodies are never logged. | **OK** |
| Password in URL | Both `login-form.tsx` and `register-form.tsx` use `method="post"`. Verified. | **OK** |

## Dependencies (`npm audit`)

At the time of this audit, `npm audit` reports 12 vulnerabilities in
`dashboard/` (4 moderate, 6 high, 2 critical). They fall into two
families:

### Family 1 — `braces` (dev-only)

The chain is `@next/eslint-plugin-next` → `fast-glob` → `micromatch`
→ `braces`. Every package in the chain is a **dev dependency**. They run
only when ESLint runs, only against source files written by the project
team, and only on a developer machine or a CI runner.

**Decision: Deferred.** `npm audit fix --force` would downgrade
`@next/eslint-plugin-next` to 14.2.35, which is a semver-major regression
and would break the flat config. Waiting for upstream is the correct
response. This finding will resolve itself when the plugin updates.

### Family 2 — `postcss` (build-time)

The chain is `next` → `postcss`. `postcss` runs at **build time**, during
`next build`, processing CSS files in the repository. The exploit
requires an attacker to control a CSS file's `sourceMappingURL` comment,
which requires write access to the source tree. At that point, they could
do far worse.

**Decision: Deferred.** `npm audit fix --force` would upgrade `next` to
16.4.2, a semver-major bump that requires re-verification of all 14
routes, the Next.js config, and the React version. That work is
substantial and should be a dedicated batch, not a security patch.

### The honest conclusion

Neither family is exploitable in this project's deployment model:

- `braces` is dev-only.
- `postcss` is build-time only, and the exploit requires source tree
  access.

The `npm audit` summary line ("12 vulnerabilities, 2 critical") is
technically accurate and operationally misleading. This document is the
correct response to it: an item-by-item analysis, not a panic upgrade
that breaks the build.

## What this audit does not cover

- **Runtime deployment security** — firewalls, TLS configuration, secret
  rotation, network policies. These are deployment responsibilities, not
  source-code responsibilities.
- **The dependency tree beyond `npm audit`** — `pip-audit` is not
  installed; a Python dependency audit is deferred. The direct
  dependencies are `fastapi`, `uvicorn`, `sqlalchemy`, `pydantic`,
  `PyJWT`, `pwdlib`, `python-multipart`, and (with `ml` extra) `numpy`,
  `joblib`, `scikit-learn`. None have known critical advisories at the
  versions pinned, but a formal scan is Batch 10+ work.
- **Clinical safety** — this is not a clinical system. The outputs are
  research data, not diagnoses. See `docs/MODEL_CARD.md`.

## Statement of compliance

No compliance claim is made. Specifically:

- No HIPAA claim.
- No GDPR claim.
- No ISO 27001 claim.
- No FDA or equivalent medical-device certification.

Any of these would require a formal compliance assessment, not a code
change. None has been performed.