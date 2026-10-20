from __future__ import annotations

import joblib

from acoustic_ml.data import generate_fixture, split_dataset
from acoustic_ml.evaluate import evaluate
from acoustic_ml.train import train_baseline


def test_train_persists_and_evaluates(tmp_path) -> None:
    samples = generate_fixture(n_per_class=30)
    split = split_dataset(samples, val_ratio=0.2, test_ratio=0.2)

    artifact = train_baseline(split, out_dir=tmp_path)
    assert artifact.path.exists()
    assert artifact.path.with_suffix(artifact.path.suffix + ".sha256").exists()

    payload = joblib.load(artifact.path)
    assert payload["score_semantic"] == "calibrated_probability"
    assert tuple(payload["feature_names"]) == split.feature_names

    proba = payload["model"].predict_proba(split.X_test)[:, 1]
    y_pred = (proba >= 0.5).astype(int)
    report = evaluate(split.y_test, y_pred, proba)
    assert report.n == len(split.y_test)
    # Fixture is intentionally easy: the model should be much better than
    # chance. This is a smoke test, not a clinical claim.
    assert report.f1 > 0.7
    assert 0.0 <= report.brier <= 1.0