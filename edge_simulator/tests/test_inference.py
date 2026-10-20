from __future__ import annotations

from pathlib import Path

from acoustic_edge.inference import load_local_model


def test_returns_none_when_artifact_missing(tmp_path: Path) -> None:
    assert load_local_model(tmp_path / "missing.joblib") is None


def test_returns_none_when_sidecar_missing(tmp_path: Path) -> None:
    p = tmp_path / "fake.joblib"
    p.write_bytes(b"not a real artifact")
    assert load_local_model(p) is None


def test_returns_none_when_hash_mismatch(tmp_path: Path) -> None:
    p = tmp_path / "fake.joblib"
    p.write_bytes(b"not a real artifact")
    (tmp_path / "fake.joblib.sha256").write_text("0" * 64, encoding="utf-8")
    assert load_local_model(p) is None