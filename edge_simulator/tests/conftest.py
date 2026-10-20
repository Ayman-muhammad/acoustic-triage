"""Shared pytest configuration for edge simulator tests.

Deliberately minimal: the pure unit tests (client, telemetry, inference)
must not import the backend. Backend-dependent fixtures live inside
``test_end_to_end.py`` so that the unit test files stay fast and free of
backend dependencies.
"""

from __future__ import annotations

import sys
from pathlib import Path

# Make the sibling ``backend/`` package importable for the one file that
# needs it. Files that do not import the backend are unaffected.
_BACKEND_DIR = Path(__file__).resolve().parents[2] / "backend"
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))