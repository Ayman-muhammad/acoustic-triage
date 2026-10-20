## Test environment

- **Pytest and Playwright use different rate-limit settings.** Pytest
  keeps the production defaults so `test_login_rate_limited_after_repeated_failures`
  and `test_register_is_rate_limited` actually verify the control.
  Playwright is run against a backend started with
  `LOGIN_RATE_LIMIT_ATTEMPTS=1000 REGISTER_RATE_LIMIT_ATTEMPTS=1000`,
  because the E2E suite registers accounts and would otherwise exhaust
  the limiter. This is intentional, documented, and enforced by
  `docs/TESTING.md`. It is not a security relaxation in production.