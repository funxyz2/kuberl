import unittest
from unittest.mock import patch

from environment import KubernetesEnv, valid_actions


class StepTests(unittest.TestCase):
    def setUp(self):
        self.env = KubernetesEnv()
        for name in ("kubectl", "subprocess.run", "time.sleep", "time.monotonic", "observe"):
            mock = self.enterContext(patch("environment." + name))
            setattr(self, "run_cmd" if name == "subprocess.run" else name.split(".")[-1], mock)
        self.monotonic.return_value = 0
        self.kubectl.return_value = {"spec": {"replicas": 3}, "status": {"readyReplicas": 1}}

    def test_pending_pods_do_not_block_up_or_down(self):
        for a in (1, -1):
            result = KubernetesEnv().step(a)
            args = self.run_cmd.call_args.args[0]
            self.assertIn("--current-replicas=3", args)
            self.assertIn(f"--replicas={3+a}", args)
            self.assertIs(result, self.observe.return_value)

    def test_hold_keeps_schedule_without_writes(self):
        self.monotonic.side_effect = [0, 2, 31, 32]
        self.env.step(0)
        self.env.step(0)
        self.assertEqual([c.args[0] for c in self.sleep.call_args_list], [28, 28])
        self.run_cmd.assert_not_called()

    def test_bounds(self):
        self.assertEqual(valid_actions(1), (0, 1))
        self.assertEqual(valid_actions(5), (-1, 0))
        for desired, action in ((1,-1), (5,1), (3,2), (3,True)):
            self.kubectl.return_value["spec"]["replicas"] = desired
            with self.assertRaises(ValueError):
                self.env.step(action)
        self.run_cmd.assert_not_called()

    def test_failed_observation_never_repeats_action(self):
        self.observe.side_effect = RuntimeError("missing metrics")
        with self.assertRaises(RuntimeError):
            self.env.step(1)
        self.run_cmd.assert_called_once()
