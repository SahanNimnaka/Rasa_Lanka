Put the trained model files here (they are not committed to Git):

- `rasalanka6_yolo11s_v2_best.pt` — current YOLO11s weights (19 MB, imgsz 640)
- `thresholds_v2.json` — its per-ingredient thresholds (photo-level)
- `rasalanka6_yolo11n_v1_best.pt` + `thresholds.json` — previous model (imgsz 416), kept for rollback

v2 comes from `D:\rasalanka-ml\runs\rl6_yolo11s_v2\`; v1 from the project's `model-6class/model/` folder.
