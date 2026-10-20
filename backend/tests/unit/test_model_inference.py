"""Unit tests for the model inference interface and its implementations."""

from __future__ import annotations

import hashlib
import pickle  # noqa: S403 - test-only, trusted local fixture
from pathlib import Path

import pytest
from app.core.errors import ServiceUnavailableError
from app.services.model_inference import (
    FeatureVector,
    InferenceResult,
    JoblibBaselineModel,
    NullModel,
)


def _fv(names: tuple[str, ...], values: tuple[float, ...]) -> FeatureVector:
    return FeatureVector(names=names, values=values)


def test_null_model_returns_unavailable() -> None:
    m = NullModel()
    result = m.predict(_fv(("a", "b"), (1.0, 2.0)))
    assert isinstance(result, InferenceResult)
    assert result.status == "unavailable"
    assert result.score is None
    assert result.score_semantic is None
    assert result.details["input_feature_count"] == 2


def test_feature_vector_length_mismatch_rejected() -> None:
    with pytest.raises(ValueError):
        FeatureVector(names=("a", "b"), values=(1.0,))


def _write_fake_artifact(
    tmp_path: Path,
    *,
    feature_names: tuple[str, ...] = ("a", "b"),
    score_semantic: str = "calibrated_probability",
) -> Path:
    """Write a pickled artifact and its .sha256 sidecar under tmp_path."""
    import numpy as np
    from sklearn.linear_model import LogisticRegression

    X = np.array([[0.0, 0.0], [1.0, 1.0]])
    y = np.array([0, 1])
    model = LogisticRegression().fit(X, y)

    payload = {
        "model": model,
        "feature_names": feature_names,
        "model_id": "test-model",
        "model_version": "1",
        "score_semantic": score_semantic,
    }
    path = tmp_path / "baseline_model.joblib"
    with path.open("wb") as fh:
        pickle.dump(payload, fh)

    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    path.with_suffix(path.suffix + ".sha256").write_text(digest, encoding="utf-8")
    return path


def test_joblib_model_loads_and_predicts(tmp_path: Path) -> None:
    artifact = _write_fake_artifact(tmp_path)
    m = JoblibBaselineModel(artifact_path=artifact, trusted_dir=tmp_path)

    result = m.predict(_fv(("a", "b"), (0.1, 0.1)))
    assert result.status == "ok"
    assert result.score is not None
    assert 0.0 <= result.score <= 1.0
    assert result.score_semantic == "calibrated_probability"


def test_joblib_model_rejects_missing_sidecar(tmp_path: Path) -> None:
    artifact = _write_fake_artifact(tmp_path)
    artifact.with_suffix(artifact.suffix + ".sha256").unlink()

    with pytest.raises(ServiceUnavailableError, match="sidecar"):
        JoblibBaselineModel(artifact_path=artifact, trusted_dir=tmp_path)


def test_joblib_model_rejects_hash_mismatch(tmp_path: Path) -> None:
    artifact = _write_fake_artifact(tmp_path)
    sidecar = artifact.with_suffix(artifact.suffix + ".sha256")
    sidecar.write_text("0" * 64, encoding="utf-8")

    with pytest.raises(ServiceUnavailableError, match="hash mismatch"):
        JoblibBaselineModel(artifact_path=artifact, trusted_dir=tmp_path)


def test_joblib_model_rejects_uncalibrated_artifact(tmp_path: Path) -> None:
    artifact = _write_fake_artifact(tmp_path, score_semantic="model_confidence")
    with pytest.raises(ServiceUnavailableError, match="calibrated"):
        JoblibBaselineModel(artifact_path=artifact, trusted_dir=tmp_path)


def test_joblib_model_rejects_feature_name_mismatch(tmp_path: Path) -> None:
    artifact = _write_fake_artifact(tmp_path, feature_names=("a", "b"))
    m = JoblibBaselineModel(artifact_path=artifact, trusted_dir=tmp_path)

    with pytest.raises(ServiceUnavailableError, match="Feature name mismatch"):
        m.predict(_fv(("x", "y"), (1.0, 2.0)))


def test_joblib_model_rejects_artifact_outside_trusted_dir(tmp_path: Path) -> None:
    outside = tmp_path.parent / "outside.joblib"
    inside = tmp_path / "inside.joblib"
    inside.write_bytes(b"not a real artifact")
    outside.write_bytes(b"not a real artifact")

    with pytest.raises(ServiceUnavailableError, match="escapes"):
        JoblibBaselineModel(artifact_path=outside, trusted_dir=tmp_path)