"""Single service worker with deterministic work time for the demo."""
import asyncio
import os
from fastapi import FastAPI
import uvicorn

app = FastAPI()
worker = asyncio.Lock()
delay = int(os.environ["SERVICE_MS"]) / 1000

@app.get("/health")
async def health():
    return {"ok": True}

@app.get("/")
async def work():
    async with worker:
        await asyncio.sleep(delay)
    return {"ok": True}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000, access_log=False)
