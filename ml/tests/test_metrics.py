from __future__ import annotations

import numpy as np

from acoustic_ml.evaluate import evaluate


def test_perfect_predictions() -> None:
    y_true = np.array([0, 1, 0, 1, 1, 0])
    y_pred = y_true.copy()
    proba = y_true.astype(float)
    r = evaluate(y_true, y_pred, proba)
    assert r.precision == 1.0
    assert r.recall == 1.0
    assert r.f1 == 1.0
    assert r.roc_auc == 1.0
    assert r.brier == 0.0


def test_worst_predictions() -> None:
    y_true = np.array([0, 1, 0, 1])
    y_pred = 1 - y_true
    proba = 1.0 - y_true.astype(float)
    r = evaluate(y_true, y_pred, proba)
    assert r.precision == 0.0
    assert r.recall == 0.0
    assert r.roc_auc == 0.0
    assert r.brier == 1.0


def test_single_class_yields_none_for_roc_auc() -> None:
    y_true = np.array([1, 1, 1, 1])
    y_pred = np.array([1, 1, 0, 1])
    proba = np.array([0.9, 0.8, 0.3, 0.7])
    r = evaluate(y_true, y_pred, proba)
    assert r.roc_auc is None