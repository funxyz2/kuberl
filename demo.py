"""Live demo. Run only on the isolated lab during a k6 test."""
from environment import KubernetesEnv
from observe import observe


def main():
    env = KubernetesEnv()
    state = observe()
    if state.desired_replicas != 1 or state.ready_replicas != 1:
        raise SystemExit("Expected one ready and one desired replica")
    if state.training_features() is None or not state.rps:
        raise SystemExit("Start k6 and warm up for 60 seconds first")
    print("Initial", state)
    for action in (1, 0, -1):
        print(action, env.step(action))


if __name__ == "__main__":
    main()
