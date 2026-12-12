"""RasaLanka ingredient recognition service (FastAPI).

POST /v1/recognize   multipart field `image` (JPEG/PNG/WebP, <= MAX_IMAGE_MB) -> ingredient list
GET  /health         model status

The image is processed in memory and never written to disk.
Configuration (environment variables):
  RECOGNITION_MODEL_PATH       path to the trained weights (default: models/rasalanka6_yolo11s_v2_best.pt)
  RECOGNITION_THRESHOLDS_PATH  per-class thresholds JSON (default: models/thresholds_v2.json)
  RECOGNITION_MODEL_VERSION    reported model id (default: rasalanka6-yolo11s-v2)
  RECOGNITION_IMGSZ            inference size (default: 640, the training size)
The v1 model (rasalanka6_yolo11n_v1_best.pt + thresholds.json, imgsz 416) is kept and
can be selected with the variables above.
  RECOGNITION_API_KEY          optional shared secret; if set, callers must send X-Recognition-Key
  MAX_IMAGE_MB                 upload limit (default: 8)
"""
from __future__ import annotations

import hmac
import os
from dataclasses import asdict
from pathlib import Path

from fastapi import Depends, FastAPI, File, Header, HTTPException, UploadFile

from .predictor import IngredientRecognizer

BASE = Path(__file__).resolve().parent.parent
MODEL_PATH = Path(os.getenv("RECOGNITION_MODEL_PATH", BASE / "models" / "rasalanka6_yolo11s_v2_best.pt"))
THRESHOLDS_PATH = Path(os.getenv("RECOGNITION_THRESHOLDS_PATH", BASE / "models" / "thresholds_v2.json"))
MODEL_VERSION = os.getenv("RECOGNITION_MODEL_VERSION", "rasalanka6-yolo11s-v2")
IMGSZ = int(os.getenv("RECOGNITION_IMGSZ", "640"))
API_KEY = os.getenv("RECOGNITION_API_KEY", "")
MAX_BYTES = int(float(os.getenv("MAX_IMAGE_MB", "8")) * 1024 * 1024)
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}

app = FastAPI(title="RasaLanka ingredient recognition", version="1.0.0")
_recognizer: IngredientRecognizer | None = None
_load_error: str | None = None


def set_recognizer(recognizer: IngredientRecognizer | None) -> None:
    """Used by tests to inject a recognizer without loading weights."""
    global _recognizer, _load_error
    _recognizer, _load_error = recognizer, None


def get_recognizer() -> IngredientRecognizer:
    global _recognizer, _load_error
    if _recognizer is None and _load_error is None:
        if not MODEL_PATH.exists():
            _load_error = f"Model weights not found at {MODEL_PATH.name}."
        else:
            try:
                _recognizer = IngredientRecognizer.from_files(MODEL_PATH, THRESHOLDS_PATH, MODEL_VERSION, IMGSZ)
            except Exception as exc:  # pragma: no cover - depends on local install
                _load_error = f"Model failed to load: {type(exc).__name__}."
    if _recognizer is None:
        raise HTTPException(status_code=503, detail={"code": "model_unavailable", "message": _load_error})
    return _recognizer


def check_key(x_recognition_key: str | None = Header(default=None)) -> None:
    if API_KEY and not hmac.compare_digest(x_recognition_key or "", API_KEY):
        raise HTTPException(status_code=401, detail={"code": "unauthorized", "message": "Invalid recognition key."})


@app.get("/health")
def health() -> dict:
    try:
        r = get_recognizer()
        return {"status": "ok", "model_version": r.model_version, "labels": r.detector.labels}
    except HTTPException as exc:
        return {"status": "unavailable", "detail": exc.detail}


@app.post("/v1/recognize", dependencies=[Depends(check_key)])
async def recognize(image: UploadFile = File(...)) -> dict:
    if image.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=415, detail={"code": "unsupported_media_type", "message": "Use a JPEG, PNG or WebP image."})
    data = await image.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=413, detail={"code": "image_too_large", "message": "The image is too large."})
    if not data:
        raise HTTPException(status_code=422, detail={"code": "empty_image", "message": "The image is empty."})
    recognizer = get_recognizer()
    try:
        result = recognizer.recognize(data)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=422, detail={"code": "unreadable_image", "message": "The image could not be read."})
    return {"status": "completed", **asdict(result)}
