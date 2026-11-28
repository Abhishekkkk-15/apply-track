from fastapi import status
from fastapi.testclient import TestClient

from app.main import create_app, get_health_probes
from app.shared.exceptions import AppError


async def _ok_probe() -> bool:
    return True


async def _fail_probe() -> bool:
    return False


def test_health_check_returns_ok() -> None:
    app = create_app()
    app.dependency_overrides[get_health_probes] = lambda: (_ok_probe, _ok_probe)
    client = TestClient(app)

    response = client.get("/api/v1/health")

    assert response.status_code == status.HTTP_200_OK
    assert response.json() == {"status": "ok", "database": "ok", "redis": "ok"}


def test_health_check_reports_degraded_when_dependency_unavailable() -> None:
    app = create_app()
    app.dependency_overrides[get_health_probes] = lambda: (_ok_probe, _fail_probe)
    client = TestClient(app)

    response = client.get("/api/v1/health")

    assert response.status_code == status.HTTP_200_OK
    assert response.json() == {"status": "degraded", "database": "ok", "redis": "unavailable"}


def test_app_error_returns_standard_envelope() -> None:
    app = create_app()

    @app.get("/api/v1/_test-error")
    async def trigger_error() -> None:
        raise AppError(code="RESOURCE_NOT_FOUND", message="Application not found", status_code=404)

    client = TestClient(app)
    response = client.get("/api/v1/_test-error")

    assert response.status_code == status.HTTP_404_NOT_FOUND
    assert response.json() == {
        "error": {
            "code": "RESOURCE_NOT_FOUND",
            "message": "Application not found",
            "details": None,
        }
    }
