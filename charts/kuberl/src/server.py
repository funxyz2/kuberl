"""Local demo control plane. Access only via kubectl port-forward."""
import fcntl
import json
import os
import subprocess
import threading
import time
import traceback
import uvicorn
from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ConfigDict
import demo

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
guard = threading.Lock()
stop = threading.Event()
def empty_rows():
    return {method: [] for method in demo.METHODS}


state = dict(phase="idle", rows=empty_rows(), busy=False)


class Params(BaseModel):
    model_config = ConfigDict(extra="forbid")
    slo: int = Field(gt=demo.delay, le=3000)
    budget: int = Field(ge=0, le=100)
    weight: float = Field(ge=0, le=20)


def authorize(req):
    if (req.headers.get("x-kuberl") != "run" or
        req.url.hostname not in ("localhost","127.0.0.1") or
        req.headers.get("origin") != "http://" + req.headers.get("host","")):
        raise HTTPException(403)

def update(**changes):
    with guard:
        state.update(changes)

def wait_ready(n):
    for _ in range(30):
        if demo.scale(ready=True)==n:
            return
        time.sleep(1)
    raise RuntimeError("Ready timeout")

def sample(rate):
    run = subprocess.run(["k6","run","--quiet","load.js"],timeout=20,
        env={**os.environ,"RATE":str(rate),"URL":f"http://{demo.target}:8000/"},
        capture_output=True, text=True)
    if run.returncode:
        print(run.stderr,flush=True)
        raise RuntimeError("k6 failed")
    return json.loads(run.stdout)

def compare(params):
    phase="done"
    restore=False
    try:
        with open("/tmp/demo.lock","w") as lock:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            if demo.scale()!=1:
                raise RuntimeError("Expected 1 replica")
            wait_ready(1)
            seq = demo.WINDOWS
            training, policies = demo.experiment(params.slo, params.budget, demo.limit, params.weight)
            update(training=training)
            try:
                for method, policy in policies.items():
                    if demo.scale() != 1:
                        demo.scale(1)
                        wait_ready(1)
                    for i,r in enumerate(seq):
                        if stop.is_set():
                            phase="stopped"
                            return
                        n=demo.scale()
                        wait_ready(n)
                        update(phase=method,index=i,rate=r,ready=n)
                        point=sample(r)
                        new=n+policy[r,n] if i+1<len(seq) else n
                        with guard:
                            state["rows"][method].append(dict(**point,rate=r,n=n,next=new))
                        if new!=n and not stop.is_set() and i+1<len(seq):
                            restore=True
                            demo.scale(new)
                if stop.is_set():
                    phase="stopped"
            finally:
                if restore:
                    update(phase="restore")
                    demo.scale(1)
                    wait_ready(1)
    except Exception:
        traceback.print_exc()
        phase="error"
    finally:
        update(phase=phase,busy=False)

@app.get("/api/status")
def status():
    with guard:
        return json.loads(json.dumps({**state,"mode":demo.mode,"max":demo.limit,
            "delay":demo.delay,"slo":demo.slo,"budget":demo.budget*100,
            "fixed":demo.cfg["fixedLambda"]}))

@app.post("/api/start")
def start(params:Params,request:Request):
    authorize(request)
    if demo.mode=="observe":
        raise HTTPException(403)
    with guard:
        if state["busy"]:
            raise HTTPException(409)
        stop.clear()
        state.clear()
        state.update(phase="init", busy=True, rows=empty_rows(),
                     params={**params.model_dump(), "pods": demo.limit}, count=len(demo.WINDOWS))
    threading.Thread(target=compare,args=(params,),daemon=True).start()
    return {"ok":True}

@app.post("/api/stop")
def cancel(request:Request):
    authorize(request)
    stop.set()
    return {"ok":True}

app.mount("/",StaticFiles(directory="web",html=True))
if __name__=="__main__":
    uvicorn.run(app,host="127.0.0.1",port=8080,access_log=False)
