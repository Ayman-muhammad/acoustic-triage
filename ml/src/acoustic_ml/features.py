"""MFCC feature extraction.

Uses only scipy and numpy. No librosa dependency. The parameters below
are the contract shared with the fixture generator and the trainer.

Contract
--------
* Sample rate: 16,000 Hz
* Frame length: 25 ms (400 samples)
* Frame hop: 10 ms (160 samples)
* FFT size: next power of two >= frame length (512)
* Mel bands: 26
* MFCC coefficients: 13
* Feature names: ``mfcc_0`` ... ``mfcc_12``

Feature extraction is deterministic: identical input waveform produces
identical output. Any change to these parameters requires a new feature
version (see ``FEATURE_VERSION``), a new fixture, and a new model
artifact. Do not silently change parameters.
"""

from __future__ import annotations

from typing import Any

import numpy as np

FEATURE_VERSION = "mfcc-v1"
SAMPLE_RATE_HZ = 16_000
FRAME_LENGTH_MS = 25
FRAME_HOP_MS = 10
N_FFT = 512
N_MEL = 26
N_MFCC = 13


def _next_pow2(n: int) -> int:
    return 1 << (n - 1).bit_length()


def _hz_to_mel(hz: float) -> float:
    return 2595.0 * np.log10(1.0 + hz / 700.0)


def _mel_to_hz(mel: float) -> float:
    return 700.0 * (10.0 ** (mel / 2595.0) - 1.0)


def _mel_filterbank(
    sample_rate: int, n_fft: int, n_mel: int
) -> np.ndarray:
    low_mel = _hz_to_mel(20.0)
    high_mel = _hz_to_mel(sample_rate / 2.0)
    mel_points = np.linspace(low_mel, high_mel, n_mel + 2)
    hz_points = np.array([_mel_to_hz(m) for m in mel_points])
    bins = np.floor((n_fft + 1) * hz_points / sample_rate).astype(int)

    filters = np.zeros((n_mel, n_fft // 2 + 1))
    for m in range(1, n_mel + 1):
        left = bins[m - 1]
        center = bins[m]
        right = bins[m + 1]
        for k in range(left, center):
            filters[m - 1, k] = (k - left) / max(1, center - left)
        for k in range(center, right):
            filters[m - 1, k] = (right - k) / max(1, right - center)
    return filters


def _frame_signal(
    waveform: np.ndarray, frame_len: int, hop: int
) -> np.ndarray:
    if waveform.ndim != 1:
        raise ValueError("waveform must be one-dimensional")
    if len(waveform) < frame_len:
        raise ValueError(
            f"waveform too short: {len(waveform)} samples < {frame_len}"
        )
    n_frames = 1 + (len(waveform) - frame_len) // hop
    idx = np.arange(frame_len)[None, :] + hop * np.arange(n_frames)[:, None]
    return waveform[idx]


def _dct_ii(x: np.ndarray, n_out: int) -> np.ndarray:
    """Type-II discrete cosine transform along axis 1."""
    N = x.shape[1]
    k = np.arange(n_out)[:, None]
    n = np.arange(N)[None, :]
    basis = np.cos(np.pi * k * (2 * n + 1) / (2 * N))
    return x @ basis.T * np.sqrt(2.0 / N)


def extract_mfcc(waveform: np.ndarray, sample_rate_hz: int = SAMPLE_RATE_HZ) -> dict[str, Any]:
    """Return ``{"names": [...], "values": [...], "version": ...}``.

    The feature names are ``mfcc_0`` ... ``mfcc_12``. The values are the
    mean of each MFCC coefficient across frames — a fixed-length summary
    suitable for a classifier. This is the format the backend accepts in
    ``observation.feature_vector``.
    """
    if sample_rate_hz != SAMPLE_RATE_HZ:
        raise ValueError(
            f"Unsupported sample rate {sample_rate_hz}; expected {SAMPLE_RATE_HZ}"
        )

    frame_len = int(FRAME_LENGTH_MS * sample_rate_hz / 1000)
    hop = int(FRAME_HOP_MS * sample_rate_hz / 1000)

    frames = _frame_signal(np.asarray(waveform, dtype=np.float64), frame_len, hop)
    window = np.hamming(frame_len)
    windowed = frames * window

    spectrum = np.abs(np.fft.rfft(windowed, n=N_FFT, axis=1)) ** 2
    filters = _mel_filterbank(sample_rate_hz, N_FFT, N_MEL)
    mel_energies = spectrum @ filters.T
    log_mel = np.log(mel_energies + 1e-10)
    mfcc_frames = _dct_ii(log_mel, N_MFCC)
    mfcc_mean = mfcc_frames.mean(axis=0)

    return {
        "names": [f"mfcc_{i}" for i in range(N_MFCC)],
        "values": [float(v) for v in mfcc_mean],
        "version": FEATURE_VERSION,
    }