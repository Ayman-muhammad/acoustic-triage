"""Fixture dataset generation and split strategy.

The fixture is synthetic. It is deterministic given a random seed. It
exists to exercise the pipeline, the split logic, and the model interface
without requiring real recordings. Do not present fixture-based metrics
as clinical evidence.

Split strategy
--------------
When subject identifiers are present, splitting is grouped by subject so
that no subject appears in more than one partition. This is the single
most important leakage guard for any audio dataset where multiple clips
come from the same recording session.

The fixture has no subjects (each row is independent), so the strategy
falls back to a stratified row split. The fallback is explicit, tested,
and logged.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass

import numpy as np

from acoustic_ml.features import SAMPLE_RATE_HZ, extract_mfcc

FIXTURE_RANDOM_SEED = 42
FIXTURE_N_PER_CLASS = 100
FIXTURE_CLIP_SECONDS = 1.0


@dataclass(frozen=True)
class FixtureSample:
    subject_id: str | None
    label: int           # 0 = normal, 1 = abnormal
    waveform: np.ndarray


def generate_fixture(
    *, seed: int = FIXTURE_RANDOM_SEED, n_per_class: int = FIXTURE_N_PER_CLASS
) -> list[FixtureSample]:
    """Generate deterministic synthetic clips.

    Two classes with different spectral envelopes:
    * Class 0 ("normal"): low-frequency dominant, low noise.
    * Class 1 ("abnormal"): higher-frequency energy, more noise.

    The distinction is real (a classifier can learn it) but has no
    clinical meaning. It exists only to exercise the pipeline.
    """
    rng = np.random.default_rng(seed)
    n_samples = int(FIXTURE_CLIP_SECONDS * SAMPLE_RATE_HZ)
    t = np.linspace(0.0, FIXTURE_CLIP_SECONDS, n_samples, endpoint=False)

    samples: list[FixtureSample] = []
    for label in (0, 1):
        for _ in range(n_per_class):
            if label == 0:
                tone = 0.6 * np.sin(2 * np.pi * 120.0 * t)
                noise = 0.05 * rng.standard_normal(n_samples)
                amp = 0.8
            else:
                tone = 0.4 * np.sin(2 * np.pi * 800.0 * t)
                noise = 0.20 * rng.standard_normal(n_samples)
                amp = 1.0
            waveform = amp * (tone + noise)
            samples.append(
                FixtureSample(subject_id=None, label=label, waveform=waveform)
            )
    return samples


def build_feature_matrix(
    samples: Iterable[FixtureSample],
) -> tuple[np.ndarray, np.ndarray, tuple[str, ...]]:
    """Return ``(X, y, feature_names)`` for the given samples."""
    X_rows: list[list[float]] = []
    y_list: list[int] = []
    feature_names: tuple[str, ...] | None = None

    for s in samples:
        extracted = extract_mfcc(s.waveform)
        if feature_names is None:
            feature_names = tuple(extracted["names"])
        X_rows.append(extracted["values"])
        y_list.append(s.label)

    if feature_names is None:
        raise ValueError("No samples provided")

    return np.array(X_rows, dtype=np.float64), np.array(y_list), feature_names


@dataclass(frozen=True)
class Split:
    X_train: np.ndarray
    y_train: np.ndarray
    X_val: np.ndarray
    y_val: np.ndarray
    X_test: np.ndarray
    y_test: np.ndarray
    feature_names: tuple[str, ...]
    split_strategy: str  # "subject_grouped" or "stratified_row"


def split_dataset(
    samples: list[FixtureSample],
    *,
    val_ratio: float = 0.15,
    test_ratio: float = 0.15,
    random_state: int = 42,
) -> Split:
    """Split into train/val/test.

    If every sample has a ``subject_id``, split by subject. Otherwise,
    split by row with stratification. The chosen strategy is recorded in
    the returned Split so callers can report it.
    """
    if val_ratio <= 0 or test_ratio <= 0 or val_ratio + test_ratio >= 1:
        raise ValueError("val_ratio and test_ratio must be in (0, 1)")

    has_subjects = all(s.subject_id for s in samples)
    if has_subjects:
        return _split_subject_grouped(
            samples, val_ratio=val_ratio, test_ratio=test_ratio,
            random_state=random_state,
        )
    return _split_stratified_row(
        samples, val_ratio=val_ratio, test_ratio=test_ratio,
        random_state=random_state,
    )


def _split_subject_grouped(
    samples: list[FixtureSample],
    *,
    val_ratio: float,
    test_ratio: float,
    random_state: int,
) -> Split:
    from sklearn.model_selection import GroupShuffleSplit

    subject_ids = [s.subject_id for s in samples]
    y = np.array([s.label for s in samples])
    groups = np.array(subject_ids)

    gss1 = GroupShuffleSplit(
        n_splits=1, test_size=val_ratio + test_ratio, random_state=random_state
    )
    train_idx, temp_idx = next(gss1.split(np.zeros(len(samples)), y, groups))
    temp_groups = groups[temp_idx]
    temp_y = y[temp_idx]

    gss2 = GroupShuffleSplit(
        n_splits=1,
        test_size=test_ratio / (val_ratio + test_ratio),
        random_state=random_state,
    )
    val_local, test_local = next(
        gss2.split(np.zeros(len(temp_idx)), temp_y, temp_groups)
    )
    val_idx = temp_idx[val_local]
    test_idx = temp_idx[test_local]

    return _assemble_split(
        samples, train_idx, val_idx, test_idx, strategy="subject_grouped"
    )


def _split_stratified_row(
    samples: list[FixtureSample],
    *,
    val_ratio: float,
    test_ratio: float,
    random_state: int,
) -> Split:
    from sklearn.model_selection import train_test_split

    y = np.array([s.label for s in samples])
    indices = np.arange(len(samples))

    train_idx, temp_idx, y_train, y_temp = train_test_split(
        indices, y,
        test_size=val_ratio + test_ratio,
        random_state=random_state,
        stratify=y,
    )
    val_idx, test_idx = train_test_split(
        temp_idx,
        test_size=test_ratio / (val_ratio + test_ratio),
        random_state=random_state,
        stratify=y_temp,
    )

    return _assemble_split(
        samples, train_idx, val_idx, test_idx, strategy="stratified_row"
    )


def _assemble_split(
    samples: list[FixtureSample],
    train_idx: np.ndarray,
    val_idx: np.ndarray,
    test_idx: np.ndarray,
    *,
    strategy: str,
) -> Split:
    X_all, y_all, feature_names = build_feature_matrix(samples)
    return Split(
        X_train=X_all[train_idx],
        y_train=y_all[train_idx],
        X_val=X_all[val_idx],
        y_val=y_all[val_idx],
        X_test=X_all[test_idx],
        y_test=y_all[test_idx],
        feature_names=feature_names,
        split_strategy=strategy,
    )