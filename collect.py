"""Collect one fixed-action, variable-load episode on the isolated kuberl01 lab."""
import json
import subprocess
import time
from dataclasses import asdict
from datetime import datetime, timezone
from pathlib import Path

from benchmark import scale, DEPLOY
from environment import KubernetesEnv, valid_actions
from observe import command, kubectl, observe

# Each adjacent pair defines a linear 30 s ramp after 60 s warm-up.
RATES = [15, 35, 60, 80, 90, 65, 35, 15, 55, 95, 120, 85, 45, 20, 45, 75, 85, 60, 30, 50, 15]
ACTIONS = [-1, 0, 0, 1, 0, 1, -1, 0, 1, 0, -1, 0, -1, 0, 0, 1, 0, 1, -1, 0]
OUT = Path("episode01")


def launch():
    script = Path("traffic.js").read_text(encoding="utf-8-sig").replace("RATES_JSON", json.dumps(RATES))
    container = {"name": "k6", "image": "grafana/k6:1.0.0",
                 "command": ["sh", "-c"], "args": ["k6 run --quiet - <<'JS'\n"+script+"\nJS"]}
    pod = {"restartPolicy": "Never", "automountServiceAccountToken": False,
           "containers": [container]}
    job = {"apiVersion": "batch/v1", "kind": "Job", "metadata": {"generateName": "episode-"},
           "spec": {"ttlSecondsAfterFinished": 3600, "backoffLimit": 0,
                    "activeDeadlineSeconds": 780, "template": {"spec": pod}}}
    return subprocess.check_output(command("create", "-f", "-", "-o", "name"),
                                   input=json.dumps(job), text=True).strip()


def logs(job):
    return subprocess.check_output(command("logs", job, "--pod-running-timeout=40s",
                                           "--request-timeout=45s"), text=True)


def main():
    initial = observe()
    if (initial.desired_replicas, initial.ready_replicas, initial.rps) != (1, 1, 0):
        raise RuntimeError("Requires one idle replica")
    if kubectl("hpa", "-o", "json")["items"]:
        raise RuntimeError("Disable competing writers first")
    OUT.mkdir(exist_ok=True)
    if any(OUT.iterdir()):
        raise FileExistsError("Move previous episode before collecting")
    job = None
    completed = False
    try:
        scale(1, 2)
        job = launch()
        print(job, flush=True)
        subprocess.run(command("wait", "--for=condition=Ready", "pod", "-l",
                               "job-name="+job.split("/")[1], "--timeout=40s",
                               "--request-timeout=45s"), check=True)
        for _ in range(25):
            lines = logs(job).splitlines()
            marker = next((s for s in lines if "START_MS=" in s), None)
            if marker:
                break
            time.sleep(1)
        if not marker:
            raise RuntimeError(lines[-3:])
        start = int(marker.split("START_MS=")[1][:13])/1000
        delay = start + 60 - time.time()
        print("warmup left", delay, flush=True)
        if not 0 < delay <= 65:
            raise RuntimeError("Check clock alignment")
        time.sleep(delay)
        env = KubernetesEnv()
        state = observe()
        with (OUT/"transitions.jsonl").open("x", encoding="utf8") as stream:
            for i, action in enumerate(ACTIONS):
                if action not in valid_actions(state.desired_replicas):
                    raise ValueError(action)
                t = time.time()
                retry = 0
                try:
                    after = env.step(action)
                except RuntimeError as exc:
                    if "Prometheus cannot scrape" not in str(exc):
                        raise
                    # Retry observation only, never execute the same action twice.
                    for retry in range(1, 6):
                        time.sleep(2)
                        try:
                            after = observe()
                            break
                        except RuntimeError:
                            if retry == 5:
                                raise
                row = dict(step=i+1, utc=datetime.fromtimestamp(t,timezone.utc).isoformat(),
                           offset_s=round(t-start-60-30*i,3), duration_s=round(time.time()-t,3),
                           retries=retry, target_rps=RATES[i:i+2], state=asdict(state),
                           action=action, next_state=asdict(after), reward=None,
                           terminated=False, truncated=i==len(ACTIONS)-1)
                stream.write(json.dumps(row, allow_nan=False)+"\n")
                stream.flush()
                print(i+1, after.ready_replicas, round(after.rps or 0,1), after.p95_latency, flush=True)
                state = after
        subprocess.run(command("wait","--for=condition=complete",job,"--timeout=55s",
                               "--request-timeout=60s"),check=True)
        summary = json.loads(logs(job).strip().splitlines()[-1])
        (OUT/"k6.json").write_text(json.dumps(summary,indent=2)+"\n")
        completed = True
    finally:
        if job and not completed:
            subprocess.run(command("delete", job, "--wait=false"), check=False)
        n = kubectl(DEPLOY,"-o","json")["spec"]["replicas"]
        if n in (2,3):
            scale(n,1)


if __name__ == "__main__":
    main()
