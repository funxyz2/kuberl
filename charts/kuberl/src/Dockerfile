FROM python:3.12-slim@sha256:df5f432ededef71dda688441d1e57f631b2427541ac6cce5cf65da41745d3f76
LABEL org.opencontainers.image.source="https://github.com/funxyz2/kuberl"
WORKDIR /demo
COPY api.py demo.py ./
ENV PYTHONDONTWRITEBYTECODE=1
USER 10001
CMD ["python", "api.py"]
