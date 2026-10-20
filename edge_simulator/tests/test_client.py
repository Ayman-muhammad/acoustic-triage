from __future__ import annotations

from unittest.mock import patch

import httpx

from acoustic_edge.client import BackendClient


def test_health_check_success() -> None:
    client = BackendClient(base_url="http://example.test", device_api_key="k")
    mock_response = httpx.Response(
        200,
        json={"status": "ok"},
        request=httpx.Request("GET", "http://example.test/api/v1/health"),
    )
    with patch("httpx.Client.request", return_value=mock_response):
        result = client.health_check()
    assert result.status_code == 200
    assert result.body["status"] == "ok"


def test_send_observation_retries_on_5xx_then_succeeds() -> None:
    client = BackendClient(
        base_url="http://example.test",
        device_api_key="k",
        base_backoff_seconds=0.0,
        max_attempts=3,
    )
    responses = [
        httpx.Response(503, json={}, request=httpx.Request("POST", "http://example.test/")),
        httpx.Response(503, json={}, request=httpx.Request("POST", "http://example.test/")),
        httpx.Response(201, json={"id": "x"}, request=httpx.Request("POST", "http://example.test/")),
    ]
    with patch("httpx.Client.request", side_effect=responses):
        result = client.send_observation({"observation_id": "o-1"})
    assert result.status_code == 201
    assert result.attempts == 3


def test_send_observation_does_not_retry_on_4xx() -> None:
    client = BackendClient(
        base_url="http://example.test",
        device_api_key="k",
        base_backoff_seconds=0.0,
    )
    response = httpx.Response(
        401, json={"error": {"code": "unauthorized"}},
        request=httpx.Request("POST", "http://example.test/"),
    )
    with patch("httpx.Client.request", return_value=response) as mocked:
        result = client.send_observation({"observation_id": "o-1"})
    assert result.status_code == 401
    assert result.attempts == 1
    assert mocked.call_count == 1