"""Local demo control plane. Access only via kubectl port-forward."""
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
from typing import Literal
import demo

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
guard = threading.Lock()
stop = threading.Event()
state = dict(phase="idle", rows=[[], []], busy=False)
profiles = {
    "rise": [6,26,26,38,38,6,6],
    "burst": [6,38,38,38,6,6],
    "short": [6,26,26,6]
}

class Params(BaseModel):
    model_config = ConfigDict(extra="forbid")
    profile: Literal["rise","burst","short"]
    slo: int = Field(ge=100, le=800)
    budget: int = Field(ge=0, le=100)
    pods: int = Field(ge=1, le=demo.limit)
    policy: Literal["adaptive"] = "adaptive"
    weight: float = Field(ge=0,le=20)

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
            demo.fcntl.flock(lock,demo.fcntl.LOCK_EX|demo.fcntl.LOCK_NB)
            if demo.scale()!=1:
                raise RuntimeError("Expected 1 replica")
            wait_ready(1)
            seq=profiles[params.profile]
            policies = [demo.train(params.slo, params.budget/100, mode,
                         params.pods, tuple(sorted(set(seq))), params.weight)
                        for mode in ("fixed", "adaptive")]
            update(weight=policies[1][0], comparison="fixed-adaptive")
            try:
                for branch, (_, policy) in enumerate(policies):
                    if branch and demo.scale()!=1:
                        demo.scale(1)
                        wait_ready(1)
                    for i,r in enumerate(seq):
                        if stop.is_set():
                            phase="stopped"
                            return
                        n=demo.scale()
                        wait_ready(n)
                        update(phase=["baseline","policy"][branch],index=i,rate=r,ready=n)
                        point=sample(r)
                        new=n+policy[r,n] if i+1<len(seq) else n
                        with guard:
                            state["rows"][branch].append(dict(**point,rate=r,n=n,next=new))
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
        state.update(phase="init",busy=True,rows=[[],[]],params=params.model_dump(),
                     count=len(profiles[params.profile]))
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
