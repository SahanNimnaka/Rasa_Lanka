"""Tests for docker/fetch_models.py (model download on container start)."""
from __future__ import annotations

import importlib.util
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent.parent / "docker" / "fetch_models.py"
spec = importlib.util.spec_from_file_location("fetch_models", SCRIPT)
fetch_models = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fetch_models)


def test_without_urls_nothing_is_downloaded(monkeypatch, tmp_path):
    monkeypatch.delenv("RECOGNITION_MODEL_URL", raising=False)
    monkeypatch.delenv("RECOGNITION_THRESHOLDS_URL", raising=False)
    monkeypatch.setenv("RECOGNITION_MODEL_PATH", str(tmp_path / "w.pt"))
    assert fetch_models.main() == 0
    assert not (tmp_path / "w.pt").exists()


def test_downloads_missing_file_and_skips_present_one(monkeypatch, tmp_path):
    source = tmp_path / "source.pt"
    source.write_bytes(b"weights")
    target = tmp_path / "models" / "w.pt"
    monkeypatch.setenv("RECOGNITION_MODEL_URL", source.as_uri())
    monkeypatch.setenv("RECOGNITION_MODEL_PATH", str(target))
    monkeypatch.delenv("RECOGNITION_THRESHOLDS_URL", raising=False)

    assert fetch_models.main() == 0
    assert target.read_bytes() == b"weights"

    source.write_bytes(b"changed")
    assert fetch_models.main() == 0
    assert target.read_bytes() == b"weights"


def test_failed_download_does_not_stop_the_service(monkeypatch, tmp_path):
    monkeypatch.setenv("RECOGNITION_MODEL_URL", (tmp_path / "missing.pt").as_uri())
    monkeypatch.setenv("RECOGNITION_MODEL_PATH", str(tmp_path / "w.pt"))
    assert fetch_models.main() == 0
    assert not (tmp_path / "w.pt").exists()
