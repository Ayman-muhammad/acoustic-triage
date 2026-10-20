"""Regenerate the deterministic fixture.

This script is idempotent: running it twice produces identical output.

Run from ``ml/``:

    python scripts/prepare_fixture.py
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from acoustic_ml.data import FIXTURE_RANDOM_SEED, generate_fixture  # noqa: E402


def main() -> int:
    samples = generate_fixture(seed=FIXTURE_RANDOM_SEED)
    n_normal = sum(1 for s in samples if s.label == 0)
    n_abnormal = sum(1 for s in samples if s.label == 1)
    print(f"Fixture generated in-memory: {len(samples)} samples")
    print(f"  normal   : {n_normal}")
    print(f"  abnormal : {n_abnormal}")
    print(f"  seed     : {FIXTURE_RANDOM_SEED}")
    print("(No files written; the fixture is generated on demand to avoid committing audio.)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())