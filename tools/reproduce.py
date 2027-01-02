"""Generate the deterministic demo fixture from the shared Python learner."""
import json
import os
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
os.environ.setdefault("TARGET", "demo-api")
os.environ.setdefault("SETTINGS", json.dumps({
    "mode": "adaptive", "serviceMs": 50, "sloMs": 300,
    "budgetPercent": 5, "maxPods": 4, "fixedLambda": 1,
}))
sys.path.insert(0, str(ROOT / "charts" / "kuberl" / "src"))
from demo import GAINS, model_trial
from penalty import PIDPenalty


def generate():
    integral = PIDPenalty(*GAINS["integral"])
    pid = PIDPenalty(*GAINS["pid"])
    trace = [
        {"cost": cost, "integral": integral.update(cost, .05), "pid": pid.update(cost, .05)}
        for cost in (.05, .30, .15, .05, 0)
    ]
    trial = model_trial(300, 5, 4, 1)
    del trial["training"]
    return "const model=" + json.dumps({"trace": trace, "trial": trial}, separators=(",", ":")) + "\n"


if __name__ == "__main__":
    output = ROOT / "docs" / "model.js"
    if sys.argv[1:] == ["--check"]:
        assert output.read_text(encoding="utf-8") == generate(), "Regenerate docs/model.js"
        print("Deterministic fixture matched")
    else:
        output.write_text(generate(), encoding="utf-8")
