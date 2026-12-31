"""Run inside the dedicated Helm runner. No third-party Python packages."""
import fcntl
import http.client
import json
import math
import os
import random
import ssl
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

cfg = json.loads(os.environ["SETTINGS"])
target = os.environ["TARGET"]
limit = int(cfg["maxPods"])
delay = int(cfg["serviceMs"])
slo = int(cfg["sloMs"])
budget = float(cfg["budgetPercent"]) / 100
mode = cfg["mode"]
rates = (6, 26, 38)

def train(slo=slo, budget=budget, mode=mode, limit=limit, rates=rates, weight0=None):
    # Tabular Q on stationary load segments, with noisy queue-delay estimates.
    rng = random.Random(42)
    weight = float(cfg["fixedLambda"] if weight0 is None else weight0) if mode == "fixed" else 1.
    q = {(r,n): {a:0. for a in (0,1,-1) if 1 <= n+a <= limit}
         for r in rates for n in range(1,limit+1)}
    for epoch in range(500):
        bad = 0
        for r in rates:
            n = rng.randint(1,limit)
            for step in range(20):
                row = q[r,n]
                a = (rng.choice(list(row)) if rng.random() < .3*(1-epoch/500)**2+.01
                     else max(row,key=row.get))
                n += a
                rho = r*delay/(1000*n)
                predicted = delay*rng.uniform(.85,1.15)/max(.01,1-rho)
                violation = int(predicted > slo)
                bad += violation
                # Penalize replica churn, including a reversal under unchanged load.
                reward = -n/limit - weight*(violation-budget) - .05*abs(a)
                row[a] += .15*(reward+.9*max(q[r,n].values())-row[a])
        if mode != "fixed":
            weight = min(20,max(.05,weight+.5*(bad/(20*len(rates))-budget)))
    return weight,{k:max(v,key=v.get) for k,v in q.items()}

def scale(n=None, ready=False):
    root = Path("/var/run/secrets/kubernetes.io/serviceaccount")
    ns = (root/"namespace").read_text().strip()
    url = f"https://kubernetes.default.svc/apis/apps/v1/namespaces/{ns}/deployments/{target}/scale"
    if ready: url = url.removesuffix("/scale")
    req = urllib.request.Request(url,headers={
        "Authorization":"Bearer "+(root/"token").read_text().strip(),
        "Content-Type":"application/merge-patch+json"})
    if n is not None:
        req.method = "PATCH"
        req.data = json.dumps({"spec":{"replicas":n}}).encode()
    with urllib.request.urlopen(req,context=ssl.create_default_context(cafile=str(root/"ca.crt")),timeout=5) as res:
        data = json.load(res)
        return data['status'].get('readyReplicas',0) if ready else data['spec']['replicas']

def request():
    conn = http.client.HTTPConnection(target,8000,timeout=3)
    start = time.monotonic()
    try:
        conn.request("GET","/")
        if conn.getresponse().status == 204:
            return 1000*(time.monotonic()-start)
    except (OSError,http.client.HTTPException):
        pass
    finally:
        conn.close()

def measure(pool,r):
    start = time.monotonic()
    jobs = []
    for i in range(4*r):
        time.sleep(max(0,start+i/r-time.monotonic()))
        jobs.append(pool.submit(request))
    values = sorted(x for job in jobs if (x:=job.result()) is not None)
    if not values:
        raise RuntimeError("No HTTP responses")
    return values[math.ceil(.95*len(values))-1],len(jobs)-len(values)

def main():
    with open("/tmp/demo.lock","w") as lock, ThreadPoolExecutor(96) as pool:
        fcntl.flock(lock,fcntl.LOCK_EX | fcntl.LOCK_NB)
        weight,policy = train()
        print(f"mode={mode}  trained lambda={weight:.2f}  target={slo}ms  budget={budget:.1%}")
        print("RPS   p95(ms)  errors   desired -> proposal    SLO")
        rounds = late = total_errors = 0
        initial = scale()
        if initial != 1:
            raise RuntimeError("Reset demo to 1 replica before starting")
        try:
            for r in (6,26,26,26,38,38,38,6,6,6,6):
                n = scale()
                p95,errors = measure(pool,r)
                rounds += 1
                late += int(p95 > slo)
                total_errors += errors
                new = n+policy[r,n]
                print(f"{r:3}   {p95:7.1f}  {errors:6}   {n:7} -> {new}       "
                      + ("FAIL" if errors or p95>slo else "OK"))
                if new != n and mode != "observe":
                    scale(new)
                    time.sleep(4)
            print(f"SUMMARY {mode}: p95 > {slo}ms: {late}/{rounds} | errors: {total_errors}")
        finally:
            if mode != "observe":
                scale(initial)
                print("Restored 1 replica")

if __name__ == "__main__":
    main()
