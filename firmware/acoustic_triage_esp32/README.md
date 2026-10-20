# ESP32 Firmware — Contract Only

**This repository does not ship working ESP32 firmware.** It ships the
contract the firmware must satisfy once implemented on real hardware.

## What exists today

- `include/simulator_contract.h` — the JSON schema and HTTP requirements
  the firmware must produce.
- `platformio.ini` — a build configuration for the ESP32 DevKit board.

## What does not exist today

- A working `src/main.cpp` implementation.
- Any hardware-tested functionality.
- Credential provisioning over the network.
- Firmware update path (OTA).

Do not claim the firmware works. Do not attach an ESP32 to a patient or a
recording subject on the basis of this repository. Hardware testing must
happen on a test bench, with a real microphone, against a real backend,
before any claim of function.

## What an engineer must implement

1. **Microphone capture** at the sample rate and frame length the feature
   extractor expects. Consult `ml/src/acoustic_ml/features.py` for the
   current contract: 16 kHz, 25 ms frames, 10 ms hop.
2. **Feature extraction** producing 13 MFCC values (mean over frames).
   On an ESP32 this is a non-trivial constraint. If the on-device DSP
   cannot match the Python implementation, the correct answer is to send
   the raw PCM to a gateway rather than to send a mislabeled feature
   vector. Do not send features that do not match the training pipeline.
3. **HTTP client** that sends `POST /api/v1/telemetry` with
   `X-Device-Key`. TLS is required for any non-local deployment.
4. **Credential provisioning.** The API key must be provisioned to the
   device at manufacturing or first-boot, stored in NVS or secure
   storage, and never committed to source control.
5. **Bounded retry.** On 5xx or timeout, retry with the same
   `observation_id`, with a backoff. On 4xx, fail without retrying.
6. **Watchdog.** If the network is down, the device must keep sampling
   and buffering rather than deadlock.

## Testing requirement

Before any claim that the firmware works, the following must be done:

- Bench test with a real microphone at the specified sample rate.
- Cross-check the feature vector against the Python implementation on
  the same audio file (they must match within numerical tolerance).
- Round-trip test against a running backend.
- Cold start and reset test.
- Wi-Fi drop and recovery test.