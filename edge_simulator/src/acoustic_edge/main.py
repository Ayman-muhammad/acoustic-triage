"""CLI entry point for the edge simulator.

Usage:
    acoustic-edge --once
    acoustic-edge --loop --interval 5
    acoustic-edge --health-check
"""

from __future__ import annotations

import argparse
import logging
import signal
import sys
import time
from pathlib import Path

from acoustic_edge.client import BackendClient
from acoustic_edge.config import load_settings
from acoustic_edge.inference import load_local_model, predict
from acoustic_edge.telemetry import build_observation

logger = logging.getLogger("acoustic_edge")


_shutdown_requested = False


def _handle_sigint(signum: int, _frame) -> None:
    global _shutdown_requested
    logger.info("shutdown_requested", extra={"event": "edge.shutdown"})
    _shutdown_requested = True


def _configure_logging(level: str) -> None:
    logging.basicConfig(
        level=level.upper(),
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )


def _validate_settings(args: argparse.Namespace) -> tuple[str, str, Path, float]:
    settings = load_settings()

    device_id = args.device_id or settings.device_id
    device_api_key = args.device_api_key or settings.device_api_key
    artifact_path = Path(args.model_artifact or settings.model_artifact_path)
    interval = args.interval if args.interval is not None else settings.interval_seconds

    if not args.health_check:
        if not device_id:
            print(
                "error: DEVICE_ID is not set (env or --device-id)", file=sys.stderr
            )
            raise SystemExit(2)
        if not device_api_key:
            print(
                "error: DEVICE_API_KEY is not set (env or --device-api-key)",
                file=sys.stderr,
            )
            raise SystemExit(2)

    return device_id, device_api_key, artifact_path, interval


def _run_once(
    client: BackendClient,
    device_id: str,
    artifact_payload: dict | None,
    sequence: int,
) -> int:
    obs = build_observation(device_id=device_id, sequence=sequence)

    if artifact_payload is not None:
        prediction = predict(
            artifact_payload, obs.feature_names, obs.feature_values
        )
        if prediction is not None:
            obs.payload.update(
                {
                    "model_id": prediction.model_id,
                    "model_version": prediction.model_version,
                    "score": prediction.score,
                    "score_semantic": prediction.score_semantic,
                }
            )
            logger.info(
                "observation_with_score",
                extra={
                    "event": "edge.tick",
                    "observation_id": obs.observation_id,
                    "score": prediction.score,
                },
            )
        else:
            logger.info(
                "observation_without_score",
                extra={
                    "event": "edge.tick",
                    "observation_id": obs.observation_id,
                    "reason": "model_feature_mismatch",
                },
            )
    else:
        logger.info(
            "observation_without_score",
            extra={
                "event": "edge.tick",
                "observation_id": obs.observation_id,
                "reason": "no_artifact",
            },
        )

    result = client.send_observation(obs.payload)
    if 200 <= result.status_code < 300:
        logger.info(
            "observation_accepted",
            extra={
                "event": "edge.accepted",
                "status": result.status_code,
                "attempts": result.attempts,
            },
        )
        return 0

    logger.error(
        "observation_rejected",
        extra={
            "event": "edge.rejected",
            "status": result.status_code,
            "body": result.body,
        },
    )
    return 1


def _build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        prog="acoustic-edge",
        description="A-Triage edge simulator",
    )
    mode = p.add_mutually_exclusive_group(required=True)
    mode.add_argument("--once", action="store_true", help="Send one observation and exit")
    mode.add_argument("--loop", action="store_true", help="Send observations continuously")
    mode.add_argument(
        "--health-check",
        action="store_true",
        help="Check backend reachability and exit",
    )
    p.add_argument("--interval", type=float, default=None, help="Seconds between ticks")
    p.add_argument("--device-id", default=None)
    p.add_argument("--device-api-key", default=None)
    p.add_argument("--model-artifact", default=None, help="Path to model artifact")
    p.add_argument("--log-level", default=None)
    return p


def main(argv: list[str] | None = None) -> int:
    args = _build_parser().parse_args(argv)

    settings = load_settings()
    _configure_logging(args.log_level or settings.log_level)

    signal.signal(signal.SIGINT, _handle_sigint)
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, _handle_sigint)

    device_id, device_api_key, artifact_path, interval = _validate_settings(args)

    client = BackendClient(
        base_url=settings.api_base_url,
        device_api_key=device_api_key,
    )

    if args.health_check:
        result = client.health_check()
        if 200 <= result.status_code < 300:
            print(f"OK: backend reachable at {settings.api_base_url}")
            return 0
        print(
            f"FAIL: backend returned HTTP {result.status_code} at {settings.api_base_url}",
            file=sys.stderr,
        )
        return 1

    artifact_payload = load_local_model(artifact_path)
    if artifact_payload is not None:
        logger.info(
            "local_model_loaded",
            extra={
                "event": "edge.model_loaded",
                "model_id": artifact_payload.get("model_id"),
                "model_version": artifact_payload.get("model_version"),
            },
        )

    if args.once:
        return _run_once(client, device_id, artifact_payload, sequence=0)

    sequence = 0
    try:
        while not _shutdown_requested:
            code = _run_once(client, device_id, artifact_payload, sequence=sequence)
            if code != 0:
                # Non-zero exit means the backend rejected this observation.
                # In loop mode we log and continue rather than crash: the
                # backend may be temporarily misconfigured and a subsequent
                # tick may succeed.
                logger.warning(
                    "tick_failed", extra={"event": "edge.tick_failed"}
                )
            sequence += 1
            for _ in range(int(interval * 10)):
                if _shutdown_requested:
                    break
                time.sleep(0.1)
    except Exception:
        logger.exception("edge_simulator_error")
        return 1

    logger.info("shutdown_clean", extra={"event": "edge.shutdown_clean"})
    return 0