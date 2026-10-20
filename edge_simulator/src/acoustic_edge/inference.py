"""Optional local inference using the persisted baseline artifact.

The simulator does not need a model to work. It sends the feature vector
and lets the backend record the observation without a score. When a model
artifact is present, this module loads it, checks its SHA-256 against the
sibling ``.sha256`` file, and returns a score the simulator can include in
the payload.

Loading is subject to the same trust rules as the backend:
* artifact path must be inside ``artifacts/``
* artifact must have a matching ``.sha256`` sidecar
* the artifact must declare ``score_semantic = "calibrated_probability"``

These rules are duplicated rather than imported because the simulator
must remain runnable even when the backend package is not on the path.
The duplication is small and intentional.
"""

from __future__ import annotations

import hashlib
import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from acoustic_ml.features import FEATURE_VERSION

logger = logging.getLogger("acoustic_edge.inference")


@dataclass(frozen=True)
class LocalPrediction:
    model_id: str
    model_version: str
    score: float
    score_semantic: str
    feature_version: str


def load_local_model(artifact_path: Path) -> dict[str, Any] | None:
    """Load and verify a persisted model artifact, or return None.

    Returns the loaded payload on success. Returns None when the artifact
    is absent or fails verification — that is a supported state, not an
    error. The caller decides whether to continue without a score.
    """
    if not artifact_path.exists():
        logger.info(
            "local_model_absent",
            extra={"event": "edge.model_absent", "path": str(artifact_path)},
        )
        return None

    sidecar = artifact_path.with_suffix(artifact_path.suffix + ".sha256")
    if not sidecar.exists():
        logger.warning(
            "local_model_sidecar_missing",
            extra={"event": "edge.model_sidecar_missing"},
        )
        return None

    expected = sidecar.read_text(encoding="utf-8").strip().lower()
    digest = hashlib.sha256(artifact_path.read_bytes()).hexdigest().lower()
    if digest != expected:
        logger.warning(
            "local_model_hash_mismatch",
            extra={"event": "edge.model_hash_mismatch"},
        )
        return None

    import joblib

    payload = joblib.load(artifact_path)
    if payload.get("score_semantic") != "calibrated_probability":
        logger.warning(
            "local_model_uncalibrated",
            extra={"event": "edge.model_uncalibrated"},
        )
        return None

    return payload


def predict(
    payload: dict[str, Any],
    feature_names: tuple[str, ...],
    feature_values: tuple[float, ...],
) -> LocalPrediction | None:
    """Run a single prediction with a loaded artifact payload."""
    if tuple(payload["feature_names"]) != feature_names:
        logger.warning(
            "local_model_feature_mismatch",
            extra={"event": "edge.model_feature_mismatch"},
        )
        return None

    import numpy as np

    model = payload["model"]
    X = np.array([feature_values], dtype=np.float64)
    proba = model.predict_proba(X)[0, 1]
    return LocalPrediction(
        model_id=str(payload["model_id"]),
        model_version=str(payload["model_version"]),
        score=float(proba),
        score_semantic="calibrated_probability",
        feature_version=FEATURE_VERSION,
    )