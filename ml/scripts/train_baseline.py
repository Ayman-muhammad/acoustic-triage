"""Train the baseline model and persist it under ``artifacts/``.

Run from ``ml/``:

    python scripts/train_baseline.py
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from acoustic_ml.data import generate_fixture, split_dataset  # noqa: E402
from acoustic_ml.evaluate import evaluate  # noqa: E402
from acoustic_ml.train import train_baseline  # noqa: E402


def main() -> int:
    print("Generating fixture...")
    samples = generate_fixture()

    print("Splitting dataset...")
    split = split_dataset(samples)
    print(f"  strategy: {split.split_strategy}")
    print(f"  train   : {split.X_train.shape[0]}")
    print(f"  val     : {split.X_val.shape[0]}")
    print(f"  test    : {split.X_test.shape[0]}")

    print("Training and calibrating...")
    # Artifact is written to the repository-level `artifacts/` directory.
    artifact = train_baseline(
        split, out_dir=Path(__file__).resolve().parents[2] / "artifacts"
    )
    print(f"  path   : {artifact.path}")
    print(f"  sha256 : {artifact.sha256}")

    print("Evaluating on held-out test set...")
    import joblib
    payload = joblib.load(artifact.path)
    model = payload["model"]
    proba = model.predict_proba(split.X_test)[:, 1]
    y_pred = (proba >= 0.5).astype(int)
    report = evaluate(split.y_test, y_pred, proba)
    print(f"  n         : {report.n}")
    print(f"  precision : {report.precision:.4f}")
    print(f"  recall    : {report.recall:.4f}")
    print(f"  f1        : {report.f1:.4f}")
    print(f"  roc_auc   : {report.roc_auc if report.roc_auc is None else round(report.roc_auc, 4)}")
    print(f"  brier     : {report.brier:.4f}")
    print(f"  confusion : {report.confusion}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())