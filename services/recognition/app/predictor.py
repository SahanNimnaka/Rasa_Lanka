"""Wraps the trained RasaLanka YOLO detector and turns detections into an ingredient list.

Each ingredient is reported once, with the confidence of its best box. An ingredient is
'confirmed' at or above its per-class threshold (chosen on the validation split during
training) and 'uncertain' between UNCERTAIN_FLOOR and that threshold. Uncertain items are
returned so the customer can tick them, but they are flagged and never auto-accepted.

A model may also be trained with "decoy" classes: lookalikes such as onion or garlic that
the app never offers. They are listed under "decoys" in the thresholds file. A decoy box
that overlaps a lower-scoring ingredient box wins, so a brown onion is not reported as
pumpkin; decoys themselves are never returned.
"""
from __future__ import annotations

import json
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Protocol

UNCERTAIN_FLOOR = 0.15
DECOY_OVERLAP = 0.45  # IoU at which a stronger decoy box cancels an ingredient box


def load_thresholds(path: Path | None) -> dict[str, float]:
    """Accepts a flat {label: threshold} file or {"thresholds": {...}, ...} with metadata."""
    if not path or not path.exists():
        return {}
    data = json.loads(path.read_text())
    data = data.get("thresholds", data) if isinstance(data, dict) else {}
    return {str(k): float(v) for k, v in data.items() if isinstance(v, (int, float))}


def load_decoys(path: Path | None) -> list[str]:
    """Decoy class names from {"decoys": [...]} in the thresholds file (none for a flat file)."""
    if not path or not path.exists():
        return []
    data = json.loads(path.read_text())
    decoys = data.get("decoys", []) if isinstance(data, dict) else []
    return [str(d) for d in decoys] if isinstance(decoys, list) else []


def iou(a: list[float], b: list[float]) -> float:
    ix = max(0.0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0.0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    union = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter
    return inter / union if union > 0 else 0.0


def floor_for(thresholds: dict[str, float]) -> float:
    """Lowest confidence worth keeping: UNCERTAIN_FLOOR, or lower if a class threshold is lower."""
    return min([UNCERTAIN_FLOOR, *thresholds.values()])


@dataclass
class Detection:
    label: str
    confidence: float
    box_xyxy_norm: list[float]


@dataclass
class Recognition:
    ingredients: list[dict[str, Any]]
    uncertain: list[dict[str, Any]]
    detections: list[dict[str, Any]]
    inference_ms: float
    model_version: str
    known_labels: list[str] = field(default_factory=list)


class Detector(Protocol):
    labels: list[str]

    def detect(self, image_bytes: bytes) -> list[Detection]: ...


class YoloDetector:
    """Loads Ultralytics weights lazily so the API can start (and report unhealthy) without them."""

    def __init__(self, weights: Path, imgsz: int = 416, device: str = "cpu", conf: float = UNCERTAIN_FLOOR) -> None:
        from ultralytics import YOLO  # imported here so tests do not need torch

        self._model = YOLO(str(weights))
        self._imgsz = imgsz
        self._device = device
        self._conf = conf
        self.labels = [self._model.names[i] for i in sorted(self._model.names)]

    def detect(self, image_bytes: bytes) -> list[Detection]:
        import io

        from PIL import Image, ImageOps

        image = ImageOps.exif_transpose(Image.open(io.BytesIO(image_bytes))).convert("RGB")
        result = self._model.predict(image, imgsz=self._imgsz, conf=self._conf, device=self._device, verbose=False)[0]
        return [
            Detection(self._model.names[int(c)], float(s), [round(float(v), 4) for v in b])
            for c, s, b in zip(result.boxes.cls.tolist(), result.boxes.conf.tolist(), result.boxes.xyxyn.tolist())
        ]


class IngredientRecognizer:
    def __init__(
        self,
        detector: Detector,
        thresholds: dict[str, float],
        model_version: str,
        decoys: list[str] | tuple[str, ...] = (),
    ) -> None:
        self.detector = detector
        self.decoys = {d for d in decoys if d in detector.labels}
        self.labels = [label for label in detector.labels if label not in self.decoys]
        self.thresholds = {label: float(thresholds.get(label, 0.5)) for label in self.labels}
        self.model_version = model_version

    def _without_decoys(self, detections: list[Detection]) -> list[Detection]:
        decoys = [d for d in detections if d.label in self.decoys and d.confidence >= UNCERTAIN_FLOOR]
        return [
            d for d in detections
            if d.label not in self.decoys
            and not any(x.confidence > d.confidence and iou(x.box_xyxy_norm, d.box_xyxy_norm) >= DECOY_OVERLAP for x in decoys)
        ]

    @classmethod
    def from_files(cls, weights: Path, thresholds_path: Path | None, model_version: str, imgsz: int = 416) -> "IngredientRecognizer":
        thresholds = load_thresholds(thresholds_path)
        detector = YoloDetector(weights, imgsz=imgsz, conf=floor_for(thresholds))
        return cls(detector, thresholds, model_version, load_decoys(thresholds_path))

    def recognize(self, image_bytes: bytes) -> Recognition:
        start = time.perf_counter()
        # Per-class floor: UNCERTAIN_FLOOR, lowered only for a class whose own threshold is lower.
        detections = [
            d for d in self._without_decoys(self.detector.detect(image_bytes))
            if d.confidence >= min(UNCERTAIN_FLOOR, self.thresholds.get(d.label, 0.5))
        ]
        best: dict[str, float] = {}
        for d in detections:
            best[d.label] = max(best.get(d.label, 0.0), d.confidence)
        ranked = sorted(best.items(), key=lambda kv: -kv[1])
        confirmed = [{"label": k, "confidence": round(v, 3)} for k, v in ranked if v >= self.thresholds.get(k, 0.5)]
        uncertain = [{"label": k, "confidence": round(v, 3)} for k, v in ranked if v < self.thresholds.get(k, 0.5)]
        return Recognition(
            ingredients=confirmed,
            uncertain=uncertain,
            detections=[{"label": d.label, "confidence": round(d.confidence, 3), "box_xyxy_norm": d.box_xyxy_norm} for d in detections],
            inference_ms=round(1000 * (time.perf_counter() - start), 1),
            model_version=self.model_version,
            known_labels=list(self.labels),
        )
