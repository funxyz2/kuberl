"""Live scaling environment for kuberl01. Importing this file does not scale."""
import subprocess
import time

from observe import State, command, kubectl, observe

INTERVAL = 30


def valid_actions(desired: int) -> tuple[int, ...]:
    return tuple(a for a in (-1, 0, 1) if 1 <= desired + a <= 5)


class KubernetesEnv:
    def __init__(self):
        self.deadline = None

    def step(self, action: int) -> State:
        if type(action) is not int or action not in (-1, 0, 1):
            raise ValueError("Expected -1, 0 or +1")

        now = time.monotonic()
        tick = now if self.deadline is None else self.deadline
        if now >= tick + INTERVAL:
            raise TimeoutError("Missed decision tick. Start a new episode.")

        deployment = kubectl("deployment", "kuberl-api", "-o", "json")
        desired = deployment["spec"]["replicas"]
        if not 1 <= desired <= 5 or action not in valid_actions(desired):
            raise ValueError(f"Scaling {desired} by {action} outside lab limits")

        if action:
            # Abort if another writer changed the desired count since our read.
            subprocess.run(command(
                "scale", "deployment/kuberl-api",
                f"--current-replicas={desired}", f"--replicas={desired + action}",
            ), check=True, timeout=12)

        self.deadline = tick + INTERVAL
        remaining = self.deadline - time.monotonic()
        if remaining < 0:
            raise TimeoutError("Overran tick. Check replicas before continuing.")
        time.sleep(remaining)
        # If this read fails, retry observe() only. The action may already be live.
        return observe()
