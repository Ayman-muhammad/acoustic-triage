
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

