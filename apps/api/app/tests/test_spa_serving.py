from pathlib import Path

from fastapi.testclient import TestClient

from app.main import _mount_spa_frontend, create_app


def test_spa_serves_index_assets_and_blocks_traversal(tmp_path: Path) -> None:
    static_dir = tmp_path / "static"
    assets_dir = static_dir / "assets"
    assets_dir.mkdir(parents=True)
    (static_dir / "index.html").write_text(
        "<html><body>ApplyTrack SPA</body></html>", encoding="utf-8"
    )
    (assets_dir / "app.js").write_text("console.log('ok');", encoding="utf-8")
    (tmp_path / "secret.txt").write_text("do-not-expose", encoding="utf-8")

    app = create_app()
    _mount_spa_frontend(app, str(static_dir), "/api/v1")

    client = TestClient(app)

    root_resp = client.get("/")
    assert root_resp.status_code == 200
    assert "ApplyTrack SPA" in root_resp.text

    route_resp = client.get("/applications/12345")
    assert route_resp.status_code == 200
    assert "ApplyTrack SPA" in route_resp.text

    asset_resp = client.get("/assets/app.js")
    assert asset_resp.status_code == 200
    assert "console.log('ok')" in asset_resp.text

    api_missing = client.get("/api/v1/nonexistent-endpoint")
    assert api_missing.status_code == 404

    traversal_resp = client.get("/../secret.txt")
    assert traversal_resp.status_code == 200
    assert "do-not-expose" not in traversal_resp.text
    assert "ApplyTrack SPA" in traversal_resp.text
