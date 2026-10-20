"""Baseline model training.

Produces a calibrated RandomForest. Calibration is not optional: any
numeric score surfaced to clients must be ``calibrated_probability`` or
explicitly labeled as uncalibrated. This module produces the former.
"""

from __future__ import annotations

import hashlib
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

import joblib
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import RandomForestClassifier

from acoustic_ml.data import Split


@dataclass(frozen=True)
class TrainedArtifact:
    path: Path
    sha256: str
    model_id: str
    model_version: str


def train_baseline(
    split: Split,
    *,
    model_id: str = "baseline-rf-v1",
    model_version: str = "1",
    random_state: int = 42,
    out_dir: Path = Path("artifacts"),
) -> TrainedArtifact:
    """Train, calibrate, and persist the baseline artifact."""
    base = RandomForestClassifier(
        n_estimators=200,
        max_depth=10,
        min_samples_leaf=2,
        random_state=random_state,
        class_weight="balanced",
    )
    calibrated = CalibratedClassifierCV(base, method="sigmoid", cv=5)
    calibrated.fit(split.X_train, split.y_train)

    payload = {
        "model": calibrated,
        "feature_names": tuple(split.feature_names),
        "model_id": model_id,
        "model_version": model_version,
        "score_semantic": "calibrated_probability",
        "trained_at": datetime.now(tz=UTC).isoformat(),
        "trained_on": {
            "n_train": int(split.X_train.shape[0]),
            "n_val": int(split.X_val.shape[0]),
            "n_test": int(split.X_test.shape[0]),
            "split_strategy": split.split_strategy,
        },
        "random_state": random_state,
    }

    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / "baseline_model.joblib"
    joblib.dump(payload, path)

    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    path.with_suffix(path.suffix + ".sha256").write_text(digest, encoding="utf-8")

    return TrainedArtifact(
        path=path,
        sha256=digest,
        model_id=model_id,
        model_version=model_version,
    )