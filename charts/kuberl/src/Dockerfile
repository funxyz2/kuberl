FROM grafana/k6:1.0.0 AS load
FROM --platform=$BUILDPLATFORM python:3.12-slim AS deps
ARG TARGETARCH
RUN case "$TARGETARCH" in amd64) arch=x86_64 ;; arm64) arch=aarch64 ;; *) exit 1 ;; esac && \
    pip install --no-cache-dir --only-binary=:all: --platform manylinux2014_$arch --platform manylinux_2_28_$arch --target /deps fastapi==0.115.12 uvicorn==0.34.3
FROM python:3.12-slim
WORKDIR /demo
COPY --from=deps /deps /usr/local/lib/python3.12/site-packages
COPY --from=load /usr/bin/k6 /usr/local/bin/k6
COPY charts/kuberl/src/*.py charts/kuberl/src/*.js ./
COPY docs/ web/
ENV PYTHONDONTWRITEBYTECODE=1 HOME=/tmp K6_NO_USAGE_REPORT=true
USER 10001
CMD ["python", "api.py"]
