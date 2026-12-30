"""Panel demonstration: ingest one synthetic acoustic observation.

Data flow:
    Synthetic acoustic fixture
        -> MFCC feature extraction
        -> Optional local model inference
        -> Authenticated backend telemetry
        -> Persisted A-Triage observation

This script does not claim to capture a real microphone signal.
It uses the same synthetic fixture generator as the ML training pipeline.
"""

from __future__ import annotations

import sys
from pathlib import Path

# Ensure the script works when invoked from the edge_simulator directory.
PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT / "src") not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT / "src"))

from acoustic_edge.client import BackendClient
from acoustic_edge.config import load_settings
from acoustic_edge.inference import load_local_model, predict
from acoustic_edge.telemetry import build_observation


def main() -> int:
    print("=" * 65)
    print("A-TRIAGE | ACOUSTIC TELEMETRY INGESTION DEMONSTRATION")
    print("=" * 65)

    print("\n[1/6] Loading existing device configuration...")

    settings = load_settings()

    if not settings.device_id:
        print("ERROR: DEVICE_ID is missing from edge_simulator/.env")
        return 1

    if not settings.device_api_key:
        print("ERROR: DEVICE_API_KEY is missing from edge_simulator/.env")
        return 1

    print(f"Device ID: {settings.device_id}")
    print(f"Backend:   {settings.api_base_url}")
    print("Device API key: loaded (hidden)")

    print("\n[2/6] Checking backend connectivity...")

    client = BackendClient(
        base_url=settings.api_base_url,
        device_api_key=settings.device_api_key,
    )

    try:
        health = client.health_check()
    except Exception as exc:
        print(f"ERROR: Backend health check failed: {type(exc).__name__}")
        return 1

    if not 200 <= health.status_code < 300:
        print(f"ERROR: Backend returned HTTP {health.status_code}")
        return 1

    print(f"Backend reachable: HTTP {health.status_code}")

    print("\n[3/6] Generating acoustic input...")

    print("Source: synthetic acoustic fixture")
    print("Purpose: demonstrate the ingestion pipeline")
    print("Not a real microphone or clinical recording")

    try:
        observation = build_observation(
            device_id=settings.device_id,
            sequence=0,
        )
    except Exception as exc:
        print(f"ERROR: Signal generation or feature extraction failed: {exc}")
        return 1

    print(f"Observation ID: {observation.observation_id}")
    print(f"Feature version: mfcc-v1")
    print(f"Extracted features: {len(observation.feature_values)}")

    print("\n[4/6] Loading and validating the local model...")

    artifact_path = Path(settings.model_artifact_path)

    if not artifact_path.is_absolute():
        artifact_path = (PROJECT_ROOT / artifact_path).resolve()

    try:
        model_payload = load_local_model(artifact_path)
    except Exception as exc:
        print(f"WARNING: Model loading failed: {type(exc).__name__}")
        model_payload = None

    if model_payload is None:
        print("No verified model available. Sending features without a score.")
    else:
        print(f"Model: {model_payload.get('model_id')}")
        print(f"Version: {model_payload.get('model_version')}")

        try:
            prediction = predict(
                model_payload,
                observation.feature_names,
                observation.feature_values,
            )
        except Exception as exc:
            print(f"WARNING: Local inference failed: {type(exc).__name__}")
            prediction = None

        if prediction is not None:
            observation.payload.update(
                {
                    "model_id": prediction.model_id,
                    "model_version": prediction.model_version,
                    "score": prediction.score,
                    "score_semantic": prediction.score_semantic,
                }
            )
            print("Local inference: completed")
            print(f"Demonstration score: {prediction.score:.6f}")
            print(f"Score semantic: {prediction.score_semantic}")
            print(
                "NOTE: This score is not a clinically validated "
                "disease probability."
            )
        else:
            print("Local inference unavailable; continuing without a score.")

    print("\n[5/6] Sending authenticated telemetry to A-Triage...")

    print("Endpoint: POST /api/v1/telemetry")
    print("Authentication: X-Device-Key")
    print("Payload contains: observation ID, timestamp, quality, MFCC features")

    try:
        result = client.send_observation(observation.payload)
    except Exception as exc:
        print(f"ERROR: Telemetry request failed: {type(exc).__name__}")
        return 1

    print(f"HTTP status: {result.status_code}")
    print(f"Attempts: {result.attempts}")

    if not 200 <= result.status_code < 300:
        print("ERROR: Backend rejected the observation.")
        print(f"Response: {result.body}")
        return 1

    print("\n[6/6] Ingestion completed successfully.")

    print("-" * 65)
    print("OBSERVATION SUMMARY")
    print("-" * 65)
    print(f"Device ID:      {settings.device_id}")
    print(f"Observation ID: {observation.observation_id}")
    print(f"HTTP status:    {result.status_code}")
    print(f"Quality state:  {observation.payload['quality_state']}")
    print(f"Feature count:  {len(observation.feature_values)}")

    print("\nBackend response:")
    for key in ("id", "observation_id", "device_id", "quality_state"):
        if key in result.body:
            print(f"{key}: {result.body[key]}")

    print("\nNext step:")
    print("Open the A-Triage dashboard and inspect the new observation.")
    print("Remember: this demonstration used synthetic acoustic input.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
