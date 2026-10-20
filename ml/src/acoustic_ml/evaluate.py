"""Evaluation metrics for the baseline model.

Reported metrics:
* Precision, recall, F1 — on the positive class.
* ROC-AUC — only meaningful when both classes are present in the test set.
* Confusion matrix.
* Brier score — calibration quality. A Brier score is reported regardless
  of what the model's ``score_semantic`` claims, because we want to know
  whether the calibration actually works.

Never report a metric on the training set. Only ``evaluate`` on held-out
data should be surfaced to humans.
"""

from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
from sklearn.metrics import (
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)


@dataclass(frozen=True)
class EvaluationReport:
    n: int
    precision: float
    recall: float
    f1: float
    roc_auc: float | None
    brier: float
    confusion: list[list[int]] = field(default_factory=list)


def evaluate(y_true: np.ndarray, y_pred: np.ndarray, proba_pos: np.ndarray) -> EvaluationReport:
    if len(y_true) == 0:
        raise ValueError("Cannot evaluate on an empty set")

    unique_classes = np.unique(y_true)
    if len(unique_classes) < 2:
        roc_auc: float | None = None
    else:
        roc_auc = float(roc_auc_score(y_true, proba_pos))

    return EvaluationReport(
        n=int(len(y_true)),
        precision=float(precision_score(y_true, y_pred, zero_division=0)),
        recall=float(recall_score(y_true, y_pred, zero_division=0)),
        f1=float(f1_score(y_true, y_pred, zero_division=0)),
        roc_auc=roc_auc,
        brier=float(brier_score_loss(y_true, proba_pos)),
        confusion=confusion_matrix(y_true, y_pred).tolist(),
    )