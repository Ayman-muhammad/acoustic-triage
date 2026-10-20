"""Regenerate the OpenAPI snapshot from a running backend.

Run this after an intentional API change, then update the dashboard's
types.ts to match, then commit both together.
"""

from __future__ import annotations

import json
import sys
import urllib.request
from pathlib import Path


BACKEND_URL = "http://127.0.0.1:8000/openapi.json"
SNAPSHOT_PATH = Path(__file__).parent / "types_snapshot.json"


def main() -> int:
    try:
        with urllib.request.urlopen(BACKEND_URL, timeout=5) as resp:
            payload = json.load(resp)
    except Exception as exc:
        print(f"Failed to fetch {BACKEND_URL}: {exc}", file=sys.stderr)
        print("Is the backend running?", file=sys.stderr)
        return 1

    payload.pop("servers", None)
    payload["info"].pop("version", None)

    SNAPSHOT_PATH.write_text(
        json.dumps(payload, indent=2, sort_keys=True),
        encoding="utf-8",
    )
    print(f"Snapshot written to {SNAPSHOT_PATH}")
    print(f"Paths: {len(payload.get('paths', {}))}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())