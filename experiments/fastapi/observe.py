"""Read-only observer for the single-worker FastAPI lab. Requires kubectl."""
import json
import math
import subprocess
from dataclasses import asdict, dataclass
from pathlib import Path
from urllib.parse import urlencode

CONFIG = Path(__file__).resolve().parents[2] / ".local" / "config"


@dataclass(frozen=True)
class State:
    rps: float | None
    rps_trend: float | None
    cpu_utilization: float | None
    memory_utilization: float | None
    ready_replicas: int
    desired_replicas: int
    p95_latency: float | None
    error_rate: float | None

    def training_features(self):
        values = (self.rps, self.rps_trend, self.cpu_utilization,
                  self.ready_replicas, self.desired_replicas, self.p95_latency)
        return None if None in values else values


def command(*args):
    return ["kubectl", "--kubeconfig", str(CONFIG), "--context=k3d-kuberl01",
            "-n", "default", "--request-timeout=8s", *args]


def kubectl(*args):
    output = subprocess.check_output(
        command("get", *args),
        timeout=12, encoding="utf-8")
    return json.loads(output)


def metrics(cpu_limit, memory_limit):
    # Use one instant query so all ranges share the same end timestamp.
    count = 'work_duration_seconds_count{job="api"}'
    rps = f"sum(rate({count}[30s]))"
    queries = {
        "rps": rps,
        "previous": f"sum(rate({count}[30s] offset 30s))",
        "cpu": 'avg(rate(process_cpu_seconds_total{job="api"}[30s]))' + f' * 100 / {cpu_limit}',
        "memory": 'avg(avg_over_time(process_resident_memory_bytes{job="api"}[30s]))' + f' * 100 / {memory_limit}',
        "p95": '1000 * histogram_quantile(0.95, sum by (le) (rate(work_duration_seconds_bucket{job="api"}[30s])))',
        "errors": 'sum(rate(work_errors_total{job="api"}[30s])) / ' + rps,
        "healthy": 'min(up{job="api"})',
    }
    query = " or ".join(
        f'label_replace(({expr}), "field", "{name}", "", "")'
        for name, expr in queries.items())
    pods = kubectl("pods", "-l", "app=lab-prom", "-o", "json")
    pod = next(p["metadata"]["name"] for p in pods["items"]
               if p["status"]["phase"] == "Running")
    path = f"/api/v1/namespaces/default/pods/{pod}:9090/proxy/api/v1/query?"
    response = kubectl("--raw", path + urlencode({"query": query}))
    result = {}
    for row in response["data"]["result"]:
        value = float(row["value"][1])
        if math.isfinite(value):
            result[row["metric"]["field"]] = value
    if result.get("healthy") != 1:
        raise RuntimeError("Prometheus cannot scrape all discovered API targets")
    return result


def observe():
    deployment = kubectl("deployment", "kuberl-api", "-o", "json")
    spec = deployment["spec"]
    limits = spec["template"]["spec"]["containers"][0]["resources"]["limits"]
    # Lab manifest uses millicores and MiB. Measure process CPU and RSS.
    if not limits["cpu"].endswith("m") or not limits["memory"].endswith("Mi"):
        raise ValueError("Expected CPU in m and memory in Mi")
    data = metrics(float(limits["cpu"][:-1])/1000, float(limits["memory"][:-2])*2**20)
    rps, previous = data.get("rps"), data.get("previous")
    trend = None if None in (rps, previous) else rps - previous
    return State(
        rps=rps, rps_trend=trend,
        cpu_utilization=data.get("cpu"), memory_utilization=data.get("memory"),
        ready_replicas=deployment["status"].get("readyReplicas", 0),
        desired_replicas=spec["replicas"],
        p95_latency=data.get("p95"), error_rate=data.get("errors"),
    )


if __name__ == "__main__":
    state = observe()
    print(json.dumps(asdict(state), indent=2))
    print("Training features:", state.training_features())
