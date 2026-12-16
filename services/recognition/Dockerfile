# syntax=docker/dockerfile:1
#
# Production image for the RasaLanka ingredient recognition service.
# Build context: services/recognition/. Builds on x86-64 and Arm64.
#
#   docker build -t rasalanka-recognition services/recognition
#   docker run -p 8077:8077 -v "$PWD/services/recognition/models:/app/models" rasalanka-recognition
#
# The model weights are not in Git. Either mount them into /app/models, or
# set RECOGNITION_MODEL_URL (and RECOGNITION_THRESHOLDS_URL) so the
# container downloads them on start (see docker/fetch_models.py).

# Debian 12 base: its package names (libglib2.0-0) are the ones used below.
FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    YOLO_CONFIG_DIR=/tmp/Ultralytics \
    PORT=8077

# OpenCV (pulled in by ultralytics) needs these shared libraries.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# CPU-only PyTorch first, so ultralytics does not pull the multi-GB CUDA build.
RUN pip install --index-url https://download.pytorch.org/whl/cpu torch torchvision

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY app ./app
COPY docker ./docker
RUN mkdir -p models && useradd --create-home --uid 10001 app && chown -R app:app /app
USER app

EXPOSE 8077
CMD ["sh", "-c", "python docker/fetch_models.py && exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT} --workers 1"]
