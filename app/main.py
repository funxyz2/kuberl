import os
from time import perf_counter

from fastapi import FastAPI, Response
from prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST

app = FastAPI(title="KubeRL CPU Lab")
POD = os.environ.get("HOSTNAME", "local")
errors = Counter("work_errors", "HTTP 5xx or uncaught errors on /work", ["pod"]).labels(POD)
duration = Histogram("work_duration_seconds", "Server time for /work",
                     ["pod"], buckets=(.005,.01,.015,.02,.03,.05,.075,.1,.2,.3,.5,1,2,5)).labels(POD)


@app.middleware("http")
async def measure(request, call_next):
    if request.url.path != "/work":
        return await call_next(request)
    with duration.time():
        try:
            response = await call_next(request)
        except Exception:
            errors.inc()
            raise
        if response.status_code >= 500:
            errors.inc()
        return response


@app.get("/metrics")
def metrics():
    return Response(generate_latest(), headers={"Content-Type": CONTENT_TYPE_LATEST})


@app.get("/health")
async def health():
    return {"status": "ok", "pod": POD}


@app.get("/work")
def work():
    # Fixed CPU work per request. No sleep or external I/O.
    start = perf_counter()
    result = sum(i * i for i in range(100_000))
    return {
        "pod": POD,
        "result": result,
        "compute_ms": round((perf_counter() - start) * 1000, 3),
    }
