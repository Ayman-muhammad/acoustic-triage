/*
 * A-Triage ESP32 device contract.
 *
 * This file documents the exact JSON shape the firmware MUST produce and
 * the HTTP request it MUST send to be compatible with the backend's
 * ingestion endpoint. It is a specification, not an implementation.
 *
 * The firmware is not implemented in this repository. Before any claim
 * that the firmware works, the following must be done on real hardware:
 *
 *   1. Implement POST to {API_BASE_URL}/api/v1/telemetry.
 *   2. Include the header: X-Device-Key: <device_api_key>
 *   3. Emit a JSON body matching the shape below.
 *   4. Handle HTTP 200 (duplicate) and 201 (created) as success.
 *   5. Implement bounded retry with the SAME observation_id on retry.
 *
 * If any of these are missing, the backend will reject the request or
 * store an unusable observation. Hardware testing is required before any
 * claim of function.
 */

 #ifndef A_TRIAGE_SIMULATOR_CONTRACT_H
 #define A_TRIAGE_SIMULATOR_CONTRACT_H
 
 /*
  * Request
  * -------
  *   POST /api/v1/telemetry
  *   Content-Type: application/json
  *   X-Device-Key: <device_api_key>
  *
  * Body (all fields marked REQUIRED must be present)
  * ------------------------------------------------
  *   {
  *     "observation_id": "<string, 1..128 chars, REQUIRED>",
  *     "observed_at": "<ISO-8601 UTC, e.g. 2026-10-19T00:00:00Z, REQUIRED>",
  *     "quality_state": "<unknown|good|degraded|invalid, default unknown>",
  *     "feature_vector": {
  *        "names": ["mfcc_0", "mfcc_1", ..., "mfcc_12"],
  *        "values": [<13 float values>]
  *     },
  *     "model_id": "<string, optional>",
  *     "model_version": "<string, optional>",
  *     "score": <float, optional, REQUIRES score_semantic>,
  *     "score_semantic": "<anomaly_score|model_confidence|calibrated_probability|clinical_risk, optional>",
  *     "score_details": { "<any object>", optional }
  *   }
  *
  * Rules:
  *   - observation_id must be unique per device for new observations.
  *     On retry, the SAME observation_id must be reused so the backend
  *     deduplicates correctly.
  *   - observed_at must be timezone-aware UTC.
  *   - If score is present, score_semantic must also be present, and
  *     should be "calibrated_probability" for any score derived from a
  *     trained model. Uncalibrated numbers must be labeled
  *     "model_confidence", never presented as probabilities.
  *   - The backend does NOT trust a device-supplied device id. The device
  *     is identified solely by the API key in the request header.
  *
  * Response
  * --------
  *   HTTP 201: first insert, body is the stored observation.
  *   HTTP 200: duplicate (same observation_id already recorded), body is
  *             the existing observation. Retry succeeds; no duplicate row.
  *   HTTP 401: invalid or revoked device key.
  *   HTTP 422: schema validation failure; the request must not be retried
  *             unchanged.
  */
 
 #endif /* A_TRIAGE_SIMULATOR_CONTRACT_H */