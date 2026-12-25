# RasaLanka ingredient recognition service

A small FastAPI service that runs the trained six-ingredient detector
(YOLO11s, `rasalanka6-yolo11s-v2`) on one photo and returns which of
**brinjal, chicken, jackfruit, parippu, potato, pumpkin** it sees.
The Laravel API calls it from `POST /api/v1/ingredient-recognition`; the
customer app never talks to it directly.

The photo is processed in memory and never written to disk.

## What it can and cannot do

- It is an **object detector**, so it can report several ingredients in one
  photo. Image-level decisions use per-class thresholds chosen for the
  photo-level question "is this ingredient in the picture?"
  (`models/thresholds_v2.json`).
- v2 was trained on about 13,400 public CC BY 4.0 photos (Roboflow Universe
  datasets and Wikimedia Commons) plus about 2,000 photos of other produce
  and lookalike pulses as negatives. Held-out test split: mAP50 0.86
  (brinjal 0.95, chicken 0.93, parippu 0.95 on only 9 photos, pumpkin 0.84,
  potato 0.78, jackfruit 0.74). Photo-level precision and recall are about
  0.96-0.98 per class; about 10% of photos with none of the six still get a
  false suggestion. Training scripts, data sources and credits are kept
  outside the repository in `D:\rasalanka-ml` (see its README).
- Known weak spots: a large whole brown onion can be read as pumpkin, cooked
  curries are not what it was trained on (it is for raw ingredients), and
  parippu has the least training data (80 photos, many of them packets).
- So the app shows results as **suggestions the customer must confirm**, and
  detections between 0.15 (or the class threshold, if lower) and the class
  threshold are returned separately as `uncertain`.
- The previous model (`rasalanka6_yolo11n_v1_best.pt` + `thresholds.json`,
  imgsz 416) can still be selected with the settings below.

## Run it on your computer

```bash
cd services/recognition
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Copy the two model files (from D:\rasalanka-ml\runs\rl6_yolo11s_v2\):
#   weights/best.pt         ->  services/recognition/models/rasalanka6_yolo11s_v2_best.pt
#   thresholds_image.json   ->  services/recognition/models/thresholds_v2.json
# They are git-ignored on purpose; do not commit them.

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
| `RECOGNITION_MODEL_PATH` | `models/rasalanka6_yolo11s_v2_best.pt` | Weights file |
| `RECOGNITION_THRESHOLDS_PATH` | `models/thresholds_v2.json` | Per-class thresholds (flat `{label: value}` or `{"thresholds": {...}}`) |
| `RECOGNITION_MODEL_VERSION` | `rasalanka6-yolo11s-v2` | Reported to the app |
| `RECOGNITION_IMGSZ` | `640` | Inference size (training size) |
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
  "model_version": "rasalanka6-yolo11s-v2",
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
