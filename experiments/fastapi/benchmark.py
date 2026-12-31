"""Run the 3.6 matrix on kuberl01 only, without another load generator or HPA."""
import json
import subprocess
import time
from dataclasses import asdict
from pathlib import Path

from observe import command, kubectl, observe

DEPLOY = "deployment/kuberl-api"


def scale(old, new):
    start = time.monotonic()
    subprocess.run(command("scale", DEPLOY, f"--current-replicas={old}",
                           f"--replicas={new}"), check=True)
    while time.monotonic() - start < 90:
        d = kubectl(DEPLOY, "-o", "json")
        status = d["status"]
        if (status.get("observedGeneration") == d["metadata"]["generation"]
                and status.get("readyReplicas") == status.get("replicas") == new):
            return round(time.monotonic()-start, 2)
        time.sleep(0.5)
    raise TimeoutError("Deployment not ready")


def trial(n, rate):
    script = """
import http from 'k6/http';
export const options = {
  noConnectionReuse:true,
  scenarios:{lab:{executor:'constant-arrival-rate',rate:RATE,timeUnit:'1s',
    duration:'40s',preAllocatedVUs:20,maxVUs:60}}
};
export default function(){http.get('http://kuberl-api/work',{timeout:'3s'});}
export function handleSummary(d){
  const m=d.metrics;
  return {stdout:JSON.stringify({
    requests:m.http_reqs.values.count, failed:m.http_req_failed.values.passes,
    dropped:m.dropped_iterations ? m.dropped_iterations.values.count : 0,
    p95_ms:m.http_req_duration.values['p(95)']
  })+'\\n'};
}
""".replace("RATE", str(rate))
    job = {"apiVersion":"batch/v1","kind":"Job","metadata":{"generateName":"matrix-"},
           "spec":{"backoffLimit":0,"ttlSecondsAfterFinished":3600,"activeDeadlineSeconds":110,
                   "template":{"spec":{"restartPolicy":"Never","automountServiceAccountToken":False,
                     "containers":[{"name":"load","image":"grafana/k6:1.0.0",
                     "command":["sh","-c"],"args":["k6 run --quiet - <<'JS'\n"+script+"\nJS"]}]}}}}
    name = subprocess.check_output(command("create","-f","-","-o","name"),
                                   input=json.dumps(job), text=True).strip()
    print(n, rate, name, flush=True)
    start = time.monotonic()
    while not kubectl(name, "-o", "json")["status"].get("active"):
        if time.monotonic()-start > 30:
            raise TimeoutError(name)
        time.sleep(.5)
    subprocess.run(command("wait","--for=condition=Ready","pod","-l",
                            "job-name="+name.split("/")[1],"--timeout=30s","--request-timeout=35s"),check=True)
    time.sleep(35)
    state = observe()
    if state.ready_replicas != n or state.desired_replicas != n:
        raise RuntimeError(state)
    subprocess.run(command("wait","--for=condition=complete",name,"--timeout=50s","--request-timeout=55s"),check=True)
    logs = subprocess.check_output(command("logs",name),text=True)
    summary = json.loads(logs.strip().splitlines()[-1])
    return dict(target=rate, job=name, k6=summary, state=asdict(state))


def main():
    state = observe()
    if state.ready_replicas != 1 or state.desired_replicas != 1 or state.rps != 0:
        raise RuntimeError("Start with one idle pod")
    results = {"ready_seconds":{}, "trials":[]}
    path = Path("matrix.json")
    if path.exists():
        raise FileExistsError("Move matrix.json before starting a new run")
    try:
        for n in (1,2,3):
            if n > 1:
                results["ready_seconds"][f"{n-1}->{n}"] = scale(n-1,n)
            for rate in (10,40,80):
                row = trial(n,rate)
                print(row,flush=True)
                results["trials"].append(row)
                path.write_text(json.dumps(results,indent=2)+"\n")
    finally:
        current = kubectl(DEPLOY,"-o","json")["spec"]["replicas"]
        if current in (2,3):
            results["ready_seconds"][f"{current}->1"] = scale(current,1)
            path.write_text(json.dumps(results,indent=2)+"\n")


if __name__ == "__main__":
    main()
