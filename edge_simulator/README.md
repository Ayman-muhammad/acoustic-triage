# Edge Simulator

A local process that simulates an edge device: it generates a synthetic
acoustic waveform, extracts MFCC features (the same features the trained
model expects), optionally runs local inference, and sends the resulting
observation to the A-Triage backend via an authenticated HTTP request.

## What it does, precisely

1. Loads configuration from `.env` and/or CLI flags.
2. Ensures the configured device has been registered on the backend.
   If registration is missing, the simulator fails clearly — it does not
   attempt to create devices.
3. Generates one 1-second synthetic waveform per tick, using the same
   generator the ML pipeline uses for its fixture. This guarantees the
   feature vector the simulator produces is byte-for-byte the same kind of
   vector the model was trained on.
4. Extracts 13 MFCC coefficients (mean over frames) via
   `acoustic_ml.features.extract_mfcc`.
5. If a model artifact is present, loads it through a trusted-path check
   and runs local inference. If it is missing, the simulator sends the
   feature vector without a score.
6. Sends `POST /api/v1/telemetry` with `X-Device-Key`.
7. On 5xx or network errors, retries with bounded exponential backoff
   (up to 5 attempts, cap 30 s). On 4xx, fails fast — retrying a 401
   forever would be a bug.
8. Retries reuse the same `observation_id` so backend idempotency on
   `(device_id, observation_id)` makes retries harmless.

## Installation

The simulator imports `acoustic_ml` and therefore must be installed
alongside the ML pipeline package. The simplest setup is to reuse the
`ml/.venv`:

```bash
cd ~/acoustic-triage/edge_simulator
source ../ml/.venv/Scripts/activate

python -m pip install -e . --no-deps
python -m pip install --timeout 120 --retries 5 "pytest>=8.0" "ruff>=0.6" "httpx>=0.27"
```

## Registering a device first

The simulator does not create devices. Register one through the dashboard
(admin → Devices → Register) or via the admin API. Copy the one-time API
key into `.env` as `DEVICE_API_KEY`.

## Usage

```bash
cd ~/acoustic-triage/edge_simulator
source ../ml/.venv/Scripts/activate
cp .env.example .env
# edit .env with your device credentials

# One observation, then exit
acoustic-edge --once

# Loop, one observation every 5 seconds
acoustic-edge --loop --interval 5

# Verify backend reachability without sending anything
acoustic-edge --health-check
```

Exit codes:
- `0` success
- `1` configuration error (missing device key, artifact invalid, etc.)
- `2` network or backend error after all retries exhausted

## What this is not

- It is **not a device driver**. It does not access a microphone.
- It does **not** claim the ESP32 firmware works. Firmware is a separate
  contract (see `firmware/acoustic_triage_esp32/`).
- It does **not** produce clinically meaningful observations. The waveform
  is synthetic. The score is meaningless outside the pipeline test.
- It does **not** bypass authentication. Every request carries a real
  device key issued by the backend.

## Tests

```bash
pytest -q
```

The `test_end_to_end.py` suite starts the real FastAPI application via
`TestClient`, registers a device, and asserts an observation is persisted
end to end. That is the proof that the simulator and the backend agree on
the contract.