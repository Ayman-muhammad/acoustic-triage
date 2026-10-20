from __future__ import annotations

from fastapi.testclient import TestClient


def test_health_returns_ok(client: TestClient) -> None:
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["env"] == "testing"
    assert body["app"] == "A-Triage"
    assert isinstance(body["version"], str) and body["version"]


def test_health_echoes_request_id_header(client: TestClient) -> None:
    r = client.get("/api/v1/health")
    assert r.headers.get("X-Request-ID")


def test_health_accepts_client_supplied_request_id(client: TestClient) -> None:
    r = client.get("/api/v1/health", headers={"X-Request-ID": "trace-123"})
    assert r.headers["X-Request-ID"] == "trace-123"


def test_health_rejects_unsafe_request_id(client: TestClient) -> None:
    r = client.get("/api/v1/health", headers={"X-Request-ID": "bad id with spaces"})
    returned = r.headers["X-Request-ID"]
    assert returned != "bad id with spaces"
    assert len(returned) >= 16


def test_ready_reports_database_ok(client: TestClient) -> None:
    r = client.get("/api/v1/ready")
    assert r.status_code == 200
    assert r.json() == {"status": "ready", "database": "ok"}


def test_unknown_route_uses_error_envelope(client: TestClient) -> None:
    r = client.get("/api/v1/does-not-exist")
    assert r.status_code == 404
    body = r.json()
    assert body["error"]["code"] == "not_found"
    assert "request_id" in body["error"]
    assert body["error"]["request_id"] != "-"


def test_method_not_allowed_uses_error_envelope(client: TestClient) -> None:
    r = client.post("/api/v1/health")
    assert r.status_code == 405
    assert r.json()["error"]["code"] == "method_not_allowed"


def test_openapi_schema_is_available_in_testing(client: TestClient) -> None:
    r = client.get("/openapi.json")
    assert r.status_code == 200
    schema = r.json()
    assert schema["info"]["title"] == "A-Triage"
    assert "/api/v1/health" in schema["paths"]
    assert "/api/v1/ready" in schema["paths"]