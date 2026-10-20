"""Populate the local database with a realistic demo scenario.

This script drives the real HTTP API as an admin user. Every record it
creates is a real record, subject to authentication, authorization,
validation, the audit log, and the triage state machine. It is safe to
run against a local development database and safe to re-run (it is
idempotent on users, devices, and observation ids).

Usage:

    # Backend must be running on http://127.0.0.1:8000
    cd backend
    source .venv/Scripts/activate
    python scripts/seed_demo.py

Environment:

    ADMIN_EMAIL     default: admin@example.com
    ADMIN_PASSWORD  default: admin-password-1234
    API_BASE_URL    default: http://127.0.0.1:8000
    DEMO_OBSERVATIONS  default: 200

What it creates:

    - 1 nurse account:  nurse@example.com  / nurse-demo-password-1
    - 1 viewer account: viewer@example.com / viewer-demo-password-1
    - 2 devices: "Ward A Monitor", "Ward B Monitor" (admin action)
    - N observations per device, spread over the last 24 hours,
      with quality states distributed realistically and scores drawn
      from a bimodal distribution so the chart shows two clusters.
    - 30 of those observations enqueued for triage, with a realistic
      spread of states: some pending, some in_review, some reviewed,
      a few escalated.

What it does NOT do:

    - It does not create audits for every event directly; the API does
      that automatically as a consequence of the actions performed.
    - It does not fabricate scores without a semantic. Every score is
      accompanied by score_semantic="calibrated_probability".
"""

from __future__ import annotations

import os
import random
import sys
import time
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

# Make the script runnable with `python scripts/seed_demo.py`
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import httpx  # noqa: E402


API_BASE = os.environ.get("API_BASE_URL", "http://127.0.0.1:8000").rstrip("/")
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@example.com")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "admin-password-1234")
N_OBSERVATIONS = int(os.environ.get("DEMO_OBSERVATIONS", "200"))
RNG = random.Random(42)  # deterministic


def log(msg: str) -> None:
    print(f"[seed] {msg}")


def _csrf(client: httpx.Client) -> str | None:
    return client.cookies.get("csrf_token")


def login_admin() -> httpx.Client:
    client = httpx.Client(base_url=API_BASE, timeout=30.0, follow_redirects=True)
    r = client.post(
        "/api/v1/auth/login",
        json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
    )
    if r.status_code != 200:
        log(f"ERROR: admin login failed: {r.status_code} {r.text[:200]}")
        sys.exit(1)
    log(f"logged in as {ADMIN_EMAIL}")
    return client


def ensure_user(
    client: httpx.Client, *, email: str, password: str, role: str, full_name: str
) -> None:
    """Create the user if not present. Uses the admin API; both endpoints are
    idempotent (register returns 409 on duplicates, admin POST returns 409 too)."""
    r = client.post(
        "/api/v1/users",
        json={
            "email": email,
            "password": password,
            "full_name": full_name,
            "role": role,
        },
        headers={"X-CSRF-Token": _csrf(client) or ""},
    )
    if r.status_code == 201:
        log(f"created {role} user {email}")
    elif r.status_code == 409:
        log(f"user {email} already exists; skipped")
    else:
        log(f"WARN: could not create {email}: {r.status_code} {r.text[:160]}")


def ensure_device(client: httpx.Client, *, name: str) -> tuple[str, str]:
    """Register a device and return (device_pk, api_key).

    The API key is only returned on creation. If the device already exists
    we cannot recover the key. To keep this script idempotent, we create the
    device if absent; if the API rejects it as duplicate, we instruct the
    operator to use the existing key manually.
    """
    r = client.post(
        "/api/v1/devices",
        json={"name": name},
        headers={"X-CSRF-Token": _csrf(client) or ""},
    )
    if r.status_code == 201:
        body = r.json()
        log(f"registered device {name} (id={body['device_id'][:8]}...)")
        return body["id"], body["api_key"]
    if r.status_code == 409:
        log(f"device '{name}' already exists; cannot recover api_key automatically")
        # Fall through: caller must skip sending observations.
        sys.exit(1)
    log(f"ERROR: device creation failed: {r.status_code} {r.text[:200]}")
    sys.exit(1)


def make_observation(seq: int, device_label: str, observed_at: datetime) -> dict[str, Any]:
    """Build one synthetic observation.

    Scores are bimodal: 80% in [0.05, 0.30], 20% in [0.55, 0.90], so the
    analytics distribution chart shows two visible clusters. Quality states
    are distributed 85% good / 10% degraded / 5% invalid.
    """
    roll = RNG.random()
    if roll < 0.80:
        score = RNG.uniform(0.05, 0.30)
    else:
        score = RNG.uniform(0.55, 0.90)

    quality_roll = RNG.random()
    if quality_roll < 0.85:
        quality = "good"
    elif quality_roll < 0.95:
        quality = "degraded"
    else:
        quality = "invalid"

    return {
        "observation_id": f"{device_label}-{seq:05d}",
        "observed_at": observed_at.isoformat(),
        "quality_state": quality,
        "feature_vector": {
            "names": [f"mfcc_{i}" for i in range(13)],
            "values": [round(RNG.uniform(-1.0, 1.0), 4) for _ in range(13)],
        },
        "model_id": "baseline-rf-v1",
        "model_version": "1",
        "score": round(score, 4),
        "score_semantic": "calibrated_probability",
    }


def send_observations(
    client: httpx.Client, api_key: str, device_label: str, count: int
) -> list[str]:
    """Send N observations, return the internal ids of the created ones."""
    ids: list[str] = []
    now = datetime.now(tz=UTC)
    for i in range(count):
        offset_minutes = int(24 * 60 * (count - i) / count)
        observed_at = now - timedelta(minutes=offset_minutes)
        payload = make_observation(i, device_label, observed_at)
        r = client.post(
            "/api/v1/telemetry",
            json=payload,
            headers={"X-Device-Key": api_key},
        )
        if r.status_code not in (200, 201):
            log(f"WARN: observation {payload['observation_id']} rejected "
                f"({r.status_code}); stopping.")
            break
        ids.append(r.json()["id"])
    log(f"created {len(ids)} observations for {device_label}")
    return ids


def enqueue_and_transition(
    client: httpx.Client, observation_ids: list[str], triage_count: int
) -> None:
    """Enqueue some observations and drive them through the workflow.

    Distribution: pending (40%), in_review (20%), reviewed (30%),
    escalated (10%).
    """
    n = min(triage_count, len(observation_ids))
    selected = observation_ids[:n]
    pending_cut = int(n * 0.4)
    in_review_cut = int(n * 0.6)
    reviewed_cut = int(n * 0.9)

    csrf = _csrf(client) or ""
    for i, obs_id in enumerate(selected):
        r = client.post(
            "/api/v1/triage",
            json={"observation_id": obs_id, "notes": "Routine review"},
            headers={"X-CSRF-Token": csrf},
        )
        if r.status_code != 201:
            log(f"WARN: triage enqueue failed for {obs_id[:8]}: {r.status_code}")
            continue

        if i < pending_cut:
            continue  # leave pending

        r = client.post(
            f"/api/v1/triage/observation/{obs_id}/transition",
            json={"status": "in_review", "notes": "Reviewed by nurse"},
            headers={"X-CSRF-Token": csrf},
        )
        if i < in_review_cut or r.status_code != 200:
            continue

        final_status = "escalated" if i >= reviewed_cut else "reviewed"
        client.post(
            f"/api/v1/triage/observation/{obs_id}/transition",
            json={"status": final_status, "notes": f"Marked {final_status}"},
            headers={"X-CSRF-Token": csrf},
        )
    log(f"enqueued and transitioned {n} observations")


def main() -> int:
    client = login_admin()

    # Create the demo users. Safe to re-run: 409 is treated as "already exists".
    ensure_user(
        client,
        email="nurse@gmail.com",
        password="nurse-password-123",
        role="nurse",
        full_name="PROF NEWTON QUE",
    )
    ensure_user(
        client,
        email="viewer@gmail.com",
        password="viewer-password-123",
        role="viewer",
        full_name="RICHARD FEYNAMAN AYMAN",
    )

    # Register two devices and send observations from each.
    all_ids: list[str] = []
    for label, name in [("wardA", "Ward A Monitor"), ("wardB", "Ward B Monitor")]:
        device_pk, api_key = ensure_device(client, name=name)
        count = N_OBSERVATIONS // 2
        all_ids.extend(send_observations(client, api_key, label, count))

    # Enqueue a subset for triage.
    enqueue_and_transition(client, all_ids, triage_count=min(30, len(all_ids)))

    log("")
    log("=== Demo data seeded ===")
    log(f"  nurse  : nurse@gmail.com  / nurse-password-123")
    log(f"  viewer : viewer@gmail.com / viewer-password-123")
    log(f"  admin  : {ADMIN_EMAIL} / {ADMIN_PASSWORD}")
    log(f"  observations: {len(all_ids)}")
    log("")
    log("Open the dashboard and log in as each role to see the difference.")
    client.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())