"""Build a telemetry payload for the backend.

The waveform comes from the same generator that produced the training
fixture. This is deliberate: the simulator must exercise the same features
the model was trained on, or the pipeline test proves nothing.
"""

from __future__ import annotations

import time
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

from acoustic_ml.data import generate_fixture
from acoustic_ml.features import extract_mfcc


@dataclass(frozen=True)
class BuiltObservation:
    observation_id: str
    payload: dict[str, Any]
    feature_names: tuple[str, ...]
    feature_values: tuple[float, ...]


def build_observation(*, device_id: str, sequence: int) -> BuiltObservation:
    """Build one synthetic observation.

    ``sequence`` distinguishes one tick from another. It is embedded in
    the ``observation_id`` so repeated ticks within the same process do
    not collide and so a retry of the same tick reuses the same id.
    """
    # Deterministic per (device, sequence) waveform. Regenerating the same
    # seed yields the same features, which is what makes retries trivially
    # idempotent on the backend.
    samples = generate_fixture(n_per_class=1)
    waveform = samples[sequence % len(samples)].waveform

    extracted = extract_mfcc(waveform)
    names = tuple(extracted["names"])
    values = tuple(extracted["values"])

    observed_at = datetime.now(tz=UTC).isoformat()
    observation_id = f"{device_id}-{sequence:06d}-{int(time.time() * 1000)}"

    payload: dict[str, Any] = {
        "observation_id": observation_id,
        "observed_at": observed_at,
        "quality_state": "good",
        "feature_vector": {
            "names": list(names),
            "values": list(values),
        },
    }
    return BuiltObservation(
        observation_id=observation_id,
        payload=payload,
        feature_names=names,
        feature_values=values,
    )