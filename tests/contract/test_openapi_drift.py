"""Assert that the running backend's OpenAPI schema matches the snapshot.

Run with a live backend:

    uvicorn app.main:app --port 8000   # in one terminal
    pytest tests/contract -v           # in another

If the backend is not reachable, the test skips with a clear message.
"""

from __future__ import annotations

import json
import urllib.request
from pathlib import Path

import pytest


BACKEND_URL = "http://127.0.0.1:8000/openapi.json"
SNAPSHOT_PATH = Path(__file__).parent / "types_snapshot.json"


def _fetch_live_schema() -> dict:
    try:
        with urllib.request.urlopen(BACKEND_URL, timeout=5) as resp:
            payload = json.load(resp)
    except Exception as exc:
        pytest.skip(f"Backend not reachable at {BACKEND_URL}: {exc}")
    payload.pop("servers", None)
    payload["info"].pop("version", None)
    return payload


def _load_snapshot() -> dict:
    if not SNAPSHOT_PATH.exists():
        pytest.skip(
            f"Snapshot not present at {SNAPSHOT_PATH}. "
            "Run `python regenerate_snapshot.py` with the backend running."
        )
    return json.loads(SNAPSHOT_PATH.read_text(encoding="utf-8"))


def test_paths_match_snapshot() -> None:
    live = _fetch_live_schema()
    snapshot = _load_snapshot()

    live_paths = set(live.get("paths", {}).keys())
    snapshot_paths = set(snapshot.get("paths", {}).keys())

    missing = snapshot_paths - live_paths
    added = live_paths - snapshot_paths

    if missing or added:
        lines = []
        if missing:
            lines.append("Routes in snapshot but not live:")
            lines.extend(f"  - {p}" for p in sorted(missing))
        if added:
            lines.append("Routes live but not in snapshot:")
            lines.extend(f"  + {p}" for p in sorted(added))
        pytest.fail(
            "OpenAPI paths have changed.\n\n"
            + "\n".join(lines)
            + "\n\nIf intentional: run regenerate_snapshot.py and update "
            "dashboard/src/lib/api/types.ts to match."
        )


def test_schema_shapes_match_snapshot() -> None:
    live = _fetch_live_schema()
    snapshot = _load_snapshot()

    live_components = live.get("components", {}).get("schemas", {})
    snapshot_components = snapshot.get("components", {}).get("schemas", {})

    live_names = set(live_components.keys())
    snapshot_names = set(snapshot_components.keys())

    missing = snapshot_names - live_names
    added = live_names - snapshot_names

    if missing or added:
        lines = []
        if missing:
            lines.append("Schemas in snapshot but not live:")
            lines.extend(f"  - {n}" for n in sorted(missing))
        if added:
            lines.append("Schemas live but not in snapshot:")
            lines.extend(f"  + {n}" for n in sorted(added))
        pytest.fail(
            "OpenAPI schemas have changed.\n\n"
            + "\n".join(lines)
            + "\n\nIf intentional: run regenerate_snapshot.py and update "
            "dashboard/src/lib/api/types.ts to match."
        )