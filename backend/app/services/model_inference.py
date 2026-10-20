"""Model inference interface and implementations.

The backend never trusts a model artifact blindly. Three defenses are in
place:

1. **Trusted directory.** Only files under ``MODEL_ARTIFACT_DIR`` are
   loadable. A path that resolves outside the directory (including via
   symlink) is rejected.
2. **Content hash.** Every artifact must have a sibling ``.sha256`` file
   whose contents match the SHA-256 of the artifact bytes. A mismatch
   refuses to load.
3. **Feature contract.** The model must declare its expected feature
   names, order, and version. The caller provides a ``FeatureVector``;
   the model validates it before predicting.

Two implementations ship in this batch:

* ``NullModel`` — always available, always returns ``status="unavailable"``.
  Used when no artifact is configured or when the model cannot be loaded.
* ``JoblibBaselineModel`` — loads a trusted artifact and predicts.
  Returns ``score_semantic="calibrated_probability"`` because the
  training pipeline applies calibration; if the artifact was trained
  without calibration, the loader rejects it.
"""

from __future__ import annotations

import hashlib
import logging
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Protocol, runtime_checkable

from app.core.config import get_settings
from app.core.errors import ServiceUnavailableError

logger = logging.getLogger("app.services.model_inference")


# ---------------------------------------------------------------------------
# Public types
# ---------------------------------------------------------------------------
@dataclass(frozen=True)
class FeatureVector:
    """Named features in a fixed order.

    The model records the exact ``names`` it was trained on. The caller
    must supply ``names`` in the same order; a mismatch is a hard failure.
    """

    names: tuple[str, ...]
    values: tuple[float, ...]

    def __post_init__(self) -> None:
        if len(self.names) != len(self.values):
            raise ValueError(
                f"FeatureVector length mismatch: {len(self.names)} names, "
                f"{len(self.values)} values"
            )


@dataclass(frozen=True)
class InferenceResult:
    """Outcome of a single prediction.

    ``status`` is one of ``"ok"``, ``"unavailable"``. ``score`` is None
    when the model is unavailable; callers must not invent a value.
    """

    status: str
    model_id: str
    model_version: str
    score: float | None
    score_semantic: str | None
    details: dict[str, Any] = field(default_factory=dict)


# ---------------------------------------------------------------------------
# Protocol
# ---------------------------------------------------------------------------
@runtime_checkable
class ModelInference(Protocol):
    model_id: str
    model_version: str

    def predict(self, features: FeatureVector) -> InferenceResult: ...


# ---------------------------------------------------------------------------
# NullModel
# ---------------------------------------------------------------------------
class NullModel:
    """An explicit "the model is not available" implementation.

    Returning a fixed score like 0.5 would be a silent lie. The system
    records the unavailability and downstream code must handle it.
    """

    model_id = "null"
    model_version = "0"

    def predict(self, features: FeatureVector) -> InferenceResult:
        return InferenceResult(
            status="unavailable",
            model_id=self.model_id,
            model_version=self.model_version,
            score=None,
            score_semantic=None,
            details={
                "reason": "no model artifact configured",
                "input_feature_count": len(features.names),
            },
        )


# ---------------------------------------------------------------------------
# JoblibBaselineModel
# ---------------------------------------------------------------------------
class JoblibBaselineModel:
    """Loads a trusted joblib artifact and predicts.

    The artifact is a dictionary with the following shape, produced by
    ``ml/scripts/train_baseline.py``::

        {
            "model": <sklearn estimator, already calibrated>,
            "feature_names": ("mfcc_0", ..., "mfcc_12"),
            "model_id": "baseline-rf-v1",
            "model_version": "1",
            "score_semantic": "calibrated_probability",
            "trained_at": "2026-10-19T...",
        }

    Loading is refused if:
    * the artifact directory is not a directory,
    * the artifact path resolves outside ``MODEL_ARTIFACT_DIR``,
    * the ``.sha256`` sidecar is missing,
    * the sidecar hash does not match the artifact bytes,
    * the artifact dict is missing required keys,
    * the score semantic is not ``calibrated_probability`` (we refuse
      uncalibrated artifacts — the API contract requires that
      distinction to be honest).
    """

    def __init__(
        self,
        *,
        artifact_path: Path,
        trusted_dir: Path,
    ) -> None:
        self.artifact_path = _validate_trusted_path(artifact_path, trusted_dir)
        _verify_sha256(self.artifact_path)

        import joblib

        payload = joblib.load(self.artifact_path)

        required_keys = {
            "model",
            "feature_names",
            "model_id",
            "model_version",
            "score_semantic",
        }
        missing = required_keys - set(payload.keys())
        if missing:
            raise ServiceUnavailableError(
                f"Model artifact missing keys: {sorted(missing)}"
            )

        if payload["score_semantic"] != "calibrated_probability":
            raise ServiceUnavailableError(
                "Model artifact is not calibrated; refusing to load. "
                "The API contract requires calibrated_probability for "
                "any numeric score exposed to clients."
            )

        self._model = payload["model"]
        self._feature_names: tuple[str, ...] = tuple(payload["feature_names"])
        self.model_id = str(payload["model_id"])
        self.model_version = str(payload["model_version"])
        self._score_semantic = "calibrated_probability"

    def predict(self, features: FeatureVector) -> InferenceResult:
        if features.names != self._feature_names:
            raise ServiceUnavailableError(
                "Feature name mismatch: model expects "
                f"{self._feature_names}, caller supplied {features.names}"
            )

        import numpy as np

        X = np.array([features.values], dtype=np.float64)
        proba = self._model.predict_proba(X)[0, 1]  # positive class probability
        score = float(proba)

        return InferenceResult(
            status="ok",
            model_id=self.model_id,
            model_version=self.model_version,
            score=score,
            score_semantic=self._score_semantic,
            details={
                "input_feature_count": len(features.names),
                "positive_class": int(self._model.classes_[1]),
            },
        )


# ---------------------------------------------------------------------------
# Factories
# ---------------------------------------------------------------------------
def build_default_model() -> ModelInference:
    """Return a ModelInference based on the configured artifact.

    Falls back to ``NullModel`` when the artifact is absent or cannot be
    loaded. The fallback is logged at WARNING but is not an error: the
    platform is explicitly designed to work without a model.
    """
    settings = get_settings()
    trusted_dir = Path(settings.model_artifact_dir)
    candidate = trusted_dir / "baseline_model.joblib"

    if not candidate.exists():
        logger.warning(
            "model_artifact_missing",
            extra={"event": "model.unavailable", "path": str(candidate)},
        )
        return NullModel()

    try:
        return JoblibBaselineModel(
            artifact_path=candidate, trusted_dir=trusted_dir
        )
    except Exception as exc:
        logger.warning(
            "model_artifact_load_failed",
            extra={"event": "model.unavailable", "error": str(exc)},
        )
        return NullModel()


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------
def _validate_trusted_path(artifact_path: Path, trusted_dir: Path) -> Path:
    if not trusted_dir.is_dir():
        raise ServiceUnavailableError(
            f"Model artifact directory does not exist: {trusted_dir}"
        )
    resolved_dir = trusted_dir.resolve(strict=True)
    try:
        resolved_artifact = artifact_path.resolve(strict=True)
    except FileNotFoundError as exc:
        raise ServiceUnavailableError(
            f"Model artifact not found: {artifact_path}"
        ) from exc

    # Reject symlinks that escape the trusted directory.
    try:
        resolved_artifact.relative_to(resolved_dir)
    except ValueError as exc:
        raise ServiceUnavailableError(
            "Model artifact path escapes the trusted directory"
        ) from exc

    return resolved_artifact


def _verify_sha256(artifact_path: Path) -> None:
    sidecar = artifact_path.with_suffix(artifact_path.suffix + ".sha256")
    if not sidecar.exists():
        raise ServiceUnavailableError(
            f"Model artifact missing integrity sidecar: {sidecar}"
        )
    expected = sidecar.read_text(encoding="utf-8").strip().lower()
    if not expected:
        raise ServiceUnavailableError("Model artifact sidecar is empty")

    digest = hashlib.sha256()
    with artifact_path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            digest.update(chunk)
    actual = digest.hexdigest().lower()

    if actual != expected:
        raise ServiceUnavailableError(
            "Model artifact hash mismatch; refusing to load"
        )