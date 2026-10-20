"""Evaluate a persisted artifact on the current fixture's test split.

Run from ``ml/``:

    python scripts/evaluate_baseline.py
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from acoustic_ml.data import generate_fixture, split_dataset  # noqa: E402
from acoustic_ml.evaluate import evaluate  # noqa: E402


def main() -> int:
    import joblib

    artifact_path = Path(__file__).resolve().parents[2] / "artifacts" / "baseline_model.joblib"
    if not artifact_path.exists():
        print(f"Artifact not found: {artifact_path}")
        print("Run: python scripts/train_baseline.py")
        return 1

    payload = joblib.load(artifact_path)
    model = payload["model"]

    samples = generate_fixture()
    split = split_dataset(samples)

    proba = model.predict_proba(split.X_test)[:, 1]
    y_pred = (proba >= 0.5).astype(int)
    report = evaluate(split.y_test, y_pred, proba)

    print(f"Artifact: {artifact_path}")
    print(f"Model: {payload['model_id']}@{payload['model_version']}")
    print(f"Split: {split.split_strategy}  n_test={report.n}")
    print(f"Precision: {report.precision:.4f}")
    print(f"Recall:    {report.recall:.4f}")
    print(f"F1:        {report.f1:.4f}")
    print(f"ROC-AUC:   {report.roc_auc if report.roc_auc is None else round(report.roc_auc, 4)}")
    print(f"Brier:     {report.brier:.4f}")
    print(f"Confusion: {report.confusion}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())