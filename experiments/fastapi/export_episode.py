"""Validate raw JSONL against k6 and export a flat CSV. No cluster required."""
import csv
import json
import math
from pathlib import Path
from datetime import datetime

from collect import ACTIONS, RATES
from observe import State


def validate(rows, summary):
    windows = summary["windows"]
    if len(rows) != 20 or len(windows) != 20:
        raise ValueError("Expected exactly 20 complete windows")
    for i, (r, w) in enumerate(zip(rows, windows)):
        s, t = r["state"], r["next_state"]
        checks = [
            r["step"] == w["step"] == i+1,
            r["action"] == ACTIONS[i],
            r["target_rps"] == RATES[i:i+2],
            t["desired_replicas"] == s["desired_replicas"] + r["action"],
            1 <= t["desired_replicas"] <= 5,
            not r["terminated"], r["truncated"] == (i == 19),
            r["reward"] is None, r["duration_s"] > 0,
            w["requests"] > 0, 0 <= w["failed"] <= w["requests"],
            math.isfinite(w["p95_ms"]) and w["p95_ms"] >= 0,
        ]
        if i:
            prev = rows[i-1]
            checks += [prev["next_state"] == s,
                       datetime.fromisoformat(prev["utc"]) < datetime.fromisoformat(r["utc"])]
        for state in (s,t):
            checks += [State(**state).training_features() is not None,
                       all(v is not None and math.isfinite(v) for v in state.values()),
                       0 <= state["error_rate"] <= 1]
        if not all(checks):
            raise ValueError(f"Inspect step {i+1}")
    if sum(w["requests"] for w in windows) > summary["requests"]:
        raise ValueError("Inconsistent request count")


def export(folder):
    rows = [json.loads(line) for line in (folder/"transitions.jsonl").read_text().splitlines()]
    summary = json.loads((folder/"k6.json").read_text())
    validate(rows,summary)
    with (folder/"transitions.csv").open("w",newline="",encoding="utf8") as f:
        for i,(r,w) in enumerate(zip(rows,summary["windows"])):
            flat = {k:v for k,v in r.items() if k not in ("state","next_state","target_rps")}
            flat["start_rps"],flat["end_rps"] = r["target_rps"]
            for name in ("state","next_state"):
                flat.update({name+"_"+k:v for k,v in r[name].items()})
            flat.update({"k6_"+k:v for k,v in w.items() if k!="step"})
            if i == 0:
                writer = csv.DictWriter(f,fieldnames=list(flat),lineterminator="\n")
                writer.writeheader()
            writer.writerow(flat)
    return rows,summary


if __name__ == "__main__":
    rows,summary = export(Path("episode01"))
    print("Validated",len(rows),"transitions")
    print("Requests in decision windows:", sum(w["requests"] for w in summary["windows"]))
