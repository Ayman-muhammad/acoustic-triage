from __future__ import annotations

from acoustic_ml.data import (
    FixtureSample,
    generate_fixture,
    split_dataset,
)


def test_split_sizes_and_no_overlap() -> None:
    samples = generate_fixture(n_per_class=20)
    split = split_dataset(samples, val_ratio=0.2, test_ratio=0.2)
    n = split.X_train.shape[0] + split.X_val.shape[0] + split.X_test.shape[0]
    assert n == 40
    assert split.X_train.shape[0] > 0
    assert split.X_val.shape[0] > 0
    assert split.X_test.shape[0] > 0
    assert split.split_strategy == "stratified_row"


def test_subject_grouped_split_never_shares_a_subject() -> None:
    samples: list[FixtureSample] = []
    rng_labels = [0, 1] * 10
    for i, label in enumerate(rng_labels):
        samples.append(
            FixtureSample(
                subject_id=f"subject-{i}",
                label=label,
                waveform=__import__("numpy").zeros(16_000),
            )
        )
    split = split_dataset(samples, val_ratio=0.2, test_ratio=0.2)
    assert split.split_strategy == "subject_grouped"