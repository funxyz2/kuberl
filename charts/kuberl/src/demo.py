"""Run inside the dedicated Helm runner. No third-party Python packages."""
import json
import os
import random
import ssl
import urllib.request
from pathlib import Path

from penalty import PIDPenalty

cfg = json.loads(os.environ["SETTINGS"])
target = os.environ["TARGET"]
limit = int(cfg["maxPods"])
delay = int(cfg["serviceMs"])
slo = int(cfg["sloMs"])
budget = float(cfg["budgetPercent"]) / 100
mode = cfg["mode"]
rates = (6, 26, 38)

WINDOWS = (6, 26, 26, 38, 38, 6, 6)
SEED = 42
EPOCHS = 500
STEPS = 20
METHODS = ("fixed", "integral", "pid")
GAINS = {"integral": (0.0, 0.5, 0.0), "pid": (2.0, 0.5, 1.0)}


def train(slo, budget, method, limit, rates, fixed_lambda):
    rng = random.Random(SEED)
    gains = GAINS.get(method)
    controller = PIDPenalty(*gains) if gains else None
    weight = float(fixed_lambda) if method == "fixed" else 0.0
    q = {(r, n): {a: 0.0 for a in (0, 1, -1) if 1 <= n+a <= limit}
         for r in rates for n in range(1, limit+1)}
    history = [{"epoch": 0, "weight": weight}]
    for epoch in range(EPOCHS):
        bad = 0
        for r in rates:
            n = rng.randint(1, limit)
            for _ in range(STEPS):
                row = q[r, n]
                # Consume the same random draws in every arm.
                exploration = rng.random()
                proposal = (0, 1, -1)[rng.randrange(3)]
                noise = rng.uniform(.85, 1.15)
                a = (proposal if proposal in row else 0) if exploration < .3*(1-epoch/EPOCHS)**2+.01 else max(row, key=row.get)
                n += a
                rho = r*delay/(1000*n)
                predicted = delay*noise/max(.01, 1-rho)
                violation = int(predicted > slo)
                bad += violation
                reward = -n/limit - weight*violation - .05*abs(a)
                row[a] += .15*(reward+.9*max(q[r, n].values())-row[a])
        cost = bad / (STEPS * len(rates))
        if controller:
            weight = controller.update(cost, budget)
        history.append({"epoch": epoch+1, "weight": weight, "violationRate": cost})
    return history, {key: max(row, key=row.get) for key, row in q.items()}


def experiment(slo, budget_percent, pods, fixed_lambda):
    rates = tuple(sorted(set(WINDOWS)))
    training = {}
    policies = {}
    for method in METHODS:
        training[method], policies[method] = train(slo, budget_percent/100, method, pods, rates, fixed_lambda)
    return training, policies


def model_trial(slo, budget_percent, pods, fixed_lambda):
    training, policies = experiment(slo, budget_percent, pods, fixed_lambda)
    rows = {}
    for method, policy in policies.items():
        n = 1
        rows[method] = []
        for index, rate in enumerate(WINDOWS):
            p = delay/max(.01, 1-rate*delay/(1000*n))
            next_n = n + policy[rate, n] if index+1 < len(WINDOWS) else n
            rows[method].append({"rate": rate, "n": n, "p": p, "next": next_n})
            n = next_n
    return {"params": {"slo": slo, "budget": budget_percent, "pods": pods, "weight": fixed_lambda},
            "training": training, "rows": rows, "phase": "done"}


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

if __name__ == "__main__":
    print(json.dumps(model_trial(slo, cfg["budgetPercent"], limit, cfg["fixedLambda"]),
                     separators=(",", ":")))
