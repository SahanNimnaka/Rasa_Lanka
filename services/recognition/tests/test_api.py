import io

import pytest
from fastapi.testclient import TestClient

from app import main
from app.predictor import Detection, IngredientRecognizer, UNCERTAIN_FLOOR


class FakeDetector:
    labels = ["brinjal", "chicken", "jackfruit", "parippu", "potato", "pumpkin"]

    def __init__(self, detections):
        self.detections = detections

    def detect(self, image_bytes):
        if image_bytes == b"broken":
            raise ValueError("cannot decode")
        return self.detections


THRESHOLDS = {"brinjal": 0.15, "chicken": 0.4, "jackfruit": 0.33, "parippu": 0.06, "potato": 0.27, "pumpkin": 0.5}


@pytest.fixture
def client():
    dets = [
        Detection("brinjal", 0.81, [0.1, 0.1, 0.4, 0.5]),
        Detection("brinjal", 0.42, [0.5, 0.1, 0.7, 0.5]),
        Detection("pumpkin", 0.31, [0.0, 0.0, 0.3, 0.3]),   # below its 0.5 threshold -> uncertain
        Detection("potato", 0.10, [0.6, 0.6, 0.8, 0.8]),    # below the floor -> dropped
    ]
    main.set_recognizer(IngredientRecognizer(FakeDetector(dets), THRESHOLDS, "test-model"))
    yield TestClient(main.app)
    main.set_recognizer(None)


def post(client, data=b"jpegbytes", ctype="image/jpeg", **kw):
    return client.post("/v1/recognize", files={"image": ("x.jpg", io.BytesIO(data), ctype)}, **kw)


def test_recognize_splits_confirmed_and_uncertain(client):
    r = post(client)
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "completed"
    assert body["model_version"] == "test-model"
    assert body["ingredients"] == [{"label": "brinjal", "confidence": 0.81}]
    assert body["uncertain"] == [{"label": "pumpkin", "confidence": 0.31}]
    assert all(d["confidence"] >= UNCERTAIN_FLOOR for d in body["detections"])
    assert len(body["detections"]) == 3


def test_rejects_wrong_type(client):
    assert post(client, ctype="text/plain").status_code == 415


def test_rejects_empty(client):
    assert post(client, data=b"").status_code == 422


def test_rejects_too_large(client, monkeypatch):
    monkeypatch.setattr(main, "MAX_BYTES", 4)
    assert post(client, data=b"0123456789").status_code == 413


def test_unreadable_image(client):
    assert post(client, data=b"broken").status_code == 422


def test_api_key_required_when_configured(client, monkeypatch):
    monkeypatch.setattr(main, "API_KEY", "secret")
    assert post(client).status_code == 401
    assert post(client, headers={"X-Recognition-Key": "secret"}).status_code == 200


def test_missing_model_reports_503(monkeypatch, tmp_path):
    main.set_recognizer(None)
    monkeypatch.setattr(main, "MODEL_PATH", tmp_path / "missing.pt")
    c = TestClient(main.app)
    assert post(c).status_code == 503
    assert c.get("/health").json()["status"] == "unavailable"
    main.set_recognizer(None)


def test_class_threshold_below_floor_is_not_dropped():
    # parippu's threshold (0.06) is below UNCERTAIN_FLOOR; its detections must still count,
    # while other classes keep the normal floor.
    dets = [Detection("parippu", 0.08, [0.2, 0.2, 0.6, 0.6]), Detection("potato", 0.10, [0.6, 0.6, 0.8, 0.8])]
    main.set_recognizer(IngredientRecognizer(FakeDetector(dets), THRESHOLDS, "test-model"))
    try:
        body = post(TestClient(main.app)).json()
        assert body["ingredients"] == [{"label": "parippu", "confidence": 0.08}]
        assert body["uncertain"] == []
    finally:
        main.set_recognizer(None)


def test_load_thresholds_accepts_flat_and_nested(tmp_path):
    from app.predictor import load_thresholds

    flat = tmp_path / "flat.json"
    flat.write_text('{"brinjal": 0.3}')
    nested = tmp_path / "nested.json"
    nested.write_text('{"model": "m", "imgsz": 640, "thresholds": {"brinjal": 0.44}}')
    assert load_thresholds(flat) == {"brinjal": 0.3}
    assert load_thresholds(nested) == {"brinjal": 0.44}
    assert load_thresholds(tmp_path / "missing.json") == {}


class DecoyDetector(FakeDetector):
    labels = FakeDetector.labels + ["onion", "garlic"]


def test_decoy_box_cancels_overlapping_weaker_ingredient():
    dets = [
        Detection("onion", 0.80, [0.10, 0.10, 0.50, 0.50]),
        Detection("pumpkin", 0.62, [0.12, 0.11, 0.50, 0.52]),  # same object, weaker -> dropped
        Detection("potato", 0.70, [0.60, 0.60, 0.90, 0.90]),   # elsewhere -> kept
        Detection("garlic", 0.40, [0.60, 0.60, 0.90, 0.90]),   # weaker than potato -> no effect
    ]
    r = IngredientRecognizer(DecoyDetector(dets), THRESHOLDS, "m", decoys=["onion", "garlic"]).recognize(b"x")
    assert r.ingredients == [{"label": "potato", "confidence": 0.7}]
    assert r.uncertain == []
    assert {d["label"] for d in r.detections} == {"potato"}
    assert "onion" not in r.known_labels and "pumpkin" in r.known_labels


def test_decoys_are_read_from_the_thresholds_file(tmp_path):
    from app.predictor import load_decoys, load_thresholds

    p = tmp_path / "t.json"
    p.write_text('{"thresholds": {"pumpkin": 0.4}, "decoys": ["onion"]}')
    assert load_thresholds(p) == {"pumpkin": 0.4}
    assert load_decoys(p) == ["onion"]
    p.write_text('{"pumpkin": 0.4}')
    assert load_decoys(p) == []
