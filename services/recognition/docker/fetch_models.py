"""Downloads the model files on container start when they are not already present.

Environment variables:
  RECOGNITION_MODEL_URL        HTTPS URL of the weights (.pt)
  RECOGNITION_THRESHOLDS_URL   HTTPS URL of the thresholds JSON (optional)
  RECOGNITION_MODEL_PATH       where the service expects the weights
  RECOGNITION_THRESHOLDS_PATH  where the service expects the thresholds
  MODEL_DOWNLOAD_TOKEN         optional bearer token (for example a GitHub token
                               for a release asset of a private repository)

A GitHub release asset URL of the form
https://api.github.com/repos/OWNER/REPO/releases/assets/ID is downloaded with
Accept: application/octet-stream. Without a URL nothing is downloaded and the
service reports 503 on /health until weights are mounted.
"""
from __future__ import annotations

import os
import shutil
import sys
import tempfile
import urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
DEFAULT_MODEL = BASE / "models" / "rasalanka6_yolo11s_v2_best.pt"
DEFAULT_THRESHOLDS = BASE / "models" / "thresholds_v2.json"


def fetch(url: str, target: Path) -> None:
    if target.exists():
        print(f"fetch_models: {target.name} already present")
        return
    headers = {"User-Agent": "rasalanka-recognition"}
    token = os.getenv("MODEL_DOWNLOAD_TOKEN", "")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if "api.github.com/" in url and "/releases/assets/" in url:
        headers["Accept"] = "application/octet-stream"
    target.parent.mkdir(parents=True, exist_ok=True)
    print(f"fetch_models: downloading {target.name}")
    request = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(request, timeout=120) as response, tempfile.NamedTemporaryFile(
        dir=target.parent, delete=False
    ) as tmp:
        shutil.copyfileobj(response, tmp)
    Path(tmp.name).replace(target)
    print(f"fetch_models: saved {target.name} ({target.stat().st_size} bytes)")


def main() -> int:
    model_url = os.getenv("RECOGNITION_MODEL_URL", "")
    thresholds_url = os.getenv("RECOGNITION_THRESHOLDS_URL", "")
    model_path = Path(os.getenv("RECOGNITION_MODEL_PATH", DEFAULT_MODEL))
    thresholds_path = Path(os.getenv("RECOGNITION_THRESHOLDS_PATH", DEFAULT_THRESHOLDS))
    try:
        if model_url:
            fetch(model_url, model_path)
        if thresholds_url:
            fetch(thresholds_url, thresholds_path)
    except Exception as exc:  # keep the service up; /health reports the missing model
        print(f"fetch_models: download failed: {type(exc).__name__}: {exc}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
