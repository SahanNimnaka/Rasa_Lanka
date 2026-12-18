# RasaLanka ingredient recognition service

A small FastAPI service that runs the existing six-ingredient detector
(YOLO11n, `rasalanka6-yolo11n-v1`) on one photo and returns which of
**brinjal, chicken, jackfruit, parippu, potato, pumpkin** it sees.
The Laravel API calls it from `POST /api/v1/ingredient-recognition`; the
customer app never talks to it directly.

The photo is processed in memory and never written to disk.

## What it can and cannot do

- It is an **object detector**, so it can report several ingredients in one
  photo. Image-level decisions use per-class thresholds chosen for the
  photo-level question "is this ingredient in the picture?"
  (`models/thresholds.json`).
- The model is intended for raw ingredients, not prepared curries.
- So the app shows results as **suggestions the customer must confirm**, and
  detections between 0.15 (or the class threshold, if lower) and the class
  threshold are returned separately as `uncertain`.

## Run it on your computer

```bash
cd services/recognition
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Put rasalanka6_yolo11n_v1_best.pt and thresholds.json in models/.
# The weights are git-ignored on purpose; do not commit them.

uvicorn app.main:app --host 127.0.0.1 --port 8077
curl http://127.0.0.1:8077/health
```

Then in `api/.env`:

```
RECOGNITION_ENABLED=true
RECOGNITION_SERVICE_URL=http://127.0.0.1:8077
```

and in `apps/customer/.env`:

```
VITE_RECOGNITION_ENABLED=true
```

Restart `php artisan serve` and `npm run dev`. On the app, take or upload a
photo and open "Your Ingredients": suggestions appear above the catalogue.

## Settings (environment variables)

| Variable | Default | Meaning |
|---|---|---|
| `RECOGNITION_MODEL_PATH` | `models/rasalanka6_yolo11n_v1_best.pt` | Weights file |
| `RECOGNITION_THRESHOLDS_PATH` | `models/thresholds.json` | Per-class thresholds (flat `{label: value}` or `{"thresholds": {...}}`) |
| `RECOGNITION_MODEL_VERSION` | `rasalanka6-yolo11n-v1` | Reported to the app |
| `RECOGNITION_IMGSZ` | `416` | Inference size (training size) |
| `RECOGNITION_API_KEY` | unset | If set, callers must send `X-Recognition-Key` (set the same value as `RECOGNITION_API_KEY` in `api/.env`) |
| `MAX_IMAGE_MB` | `8` | Upload limit |

## API

`GET /health` returns `{"status":"ok", ...}` or 503 if the model is missing.

`POST /v1/recognize` (multipart field `image`, JPEG/PNG/WebP) returns:

```json
{
  "status": "completed",
  "ingredients": [{"label": "brinjal", "confidence": 0.58}],
  "uncertain":   [{"label": "pumpkin", "confidence": 0.21}],
  "detections":  [{"label": "brinjal", "confidence": 0.58, "box_xyxy_norm": [0.1, 0.2, 0.5, 0.6]}],
  "inference_ms": 31.0,
  "model_version": "rasalanka6-yolo11n-v1",
  "known_labels": ["brinjal", "chicken", "jackfruit", "parippu", "potato", "pumpkin"]
}
```

(Values above are an illustration of the shape, not a model result.)

## Tests

```bash
pip install -r requirements-dev.txt
python -m pytest -q
```

The tests use a fake detector, so they run without the weights.
