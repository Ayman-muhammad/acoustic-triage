from __future__ import annotations

from acoustic_edge.telemetry import build_observation


def test_observation_shape() -> None:
    obs = build_observation(device_id="dev-1", sequence=0)
    p = obs.payload
    assert p["observation_id"].startswith("dev-1-")
    assert "observed_at" in p
    assert p["quality_state"] == "good"
    assert p["feature_vector"]["names"][0] == "mfcc_0"
    assert len(p["feature_vector"]["values"]) == 13


def test_different_sequences_produce_different_ids() -> None:
    a = build_observation(device_id="dev-1", sequence=0)
    b = build_observation(device_id="dev-1", sequence=1)
    assert a.observation_id != b.observation_id