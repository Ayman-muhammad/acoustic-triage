from __future__ import annotations

import numpy as np

from acoustic_ml.features import N_MFCC, extract_mfcc


def test_feature_shape_and_names() -> None:
    waveform = np.sin(2 * np.pi * 440.0 * np.linspace(0, 1, 16_000, endpoint=False))
    out = extract_mfcc(waveform)
    assert len(out["names"]) == N_MFCC
    assert len(out["values"]) == N_MFCC
    assert out["names"][0] == "mfcc_0"
    assert out["names"][-1] == f"mfcc_{N_MFCC - 1}"


def test_feature_extraction_is_deterministic() -> None:
    rng = np.random.default_rng(0)
    waveform = rng.standard_normal(16_000)
    a = extract_mfcc(waveform)
    b = extract_mfcc(waveform)
    assert a["values"] == b["values"]


def test_rejects_short_waveform() -> None:
    import pytest

    with pytest.raises(ValueError):
        extract_mfcc(np.zeros(10))


def test_rejects_wrong_sample_rate() -> None:
    import pytest

    with pytest.raises(ValueError):
        extract_mfcc(np.zeros(16_000), sample_rate_hz=44_100)