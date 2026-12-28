import io

import pytest
from PIL import Image

from config import settings


def image(size=(120, 80), fmt="PNG"):
    buf = io.BytesIO()
    Image.new("RGB", size, (30, 120, 200)).save(buf, fmt)
    return buf.getvalue()


def upload(client, data, name="a.png", **form):
    return client.post("/api/pixelate", files={"file": (name, data, "image/png")}, data={"mode": "Grid", **form})


@pytest.mark.parametrize("mode", ["Grid", "Segment"])
def test_ordinary_image_works(client, mode):
    r = upload(client, image((400, 300)), mode=mode)
    assert r.status_code == 200 and r.json()["image"].startswith("data:image/png")


def test_custom_palette(client):
    r = upload(client, image(), palette_type="custom", custom_colors=["#000000", "#ffffff"])
    assert r.status_code == 200 and len(r.json()["swatches"]) == 2
    assert upload(client, image(), palette_type="custom", custom_colors=["red"]).status_code == 400


def test_content_not_extension_decides(client):
    assert upload(client, image(fmt="JPEG"), "photo.txt").status_code == 200
    assert upload(client, b"this is not an image", "photo.png").status_code == 400
    assert upload(client, image(fmt="TIFF"), "photo.png").status_code == 400
    assert upload(client, image()[:60], "photo.png").status_code == 400


def test_too_large_file(client, monkeypatch):
    monkeypatch.setattr(settings, "max_upload_bytes", 1000)
    assert upload(client, b"0" * 5000).status_code == 413
    assert upload(client, b"0" * (2 * 1024 * 1024)).status_code == 413


@pytest.mark.parametrize("size", [(10, 9000), (9000, 10), (7000, 7000)])
def test_dimension_limits(client, size):
    assert upload(client, image(size)).status_code == 413


def test_tall_and_wide_within_limits_are_shrunk(client):
    for size in [(500, 6000), (6000, 500)]:
        body = upload(client, image(size)).json()
        assert body["width"] <= 1000 and body["height"] <= 2000


def test_upload_rate_limit(client, monkeypatch):
    monkeypatch.setattr(settings, "upload_rate_per_minute", 2)
    assert [upload(client, image()).status_code for _ in range(3)] == [200, 200, 429]
