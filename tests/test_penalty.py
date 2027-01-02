import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "charts" / "kuberl" / "src"))
from penalty import PIDPenalty


class Algorithm2(unittest.TestCase):
    def test_hand_calculated_trace(self):
        integral = PIDPenalty(0, .5, 0)
        pid = PIDPenalty(2, .5, 1)
        costs = [.05, .30, .15, .05, 0]
        for cost, expected_i, expected_pid in zip(
            costs, [0, .125, .175, .175, .15], [.05, .875, .375, .175, .05],
            strict=True,
        ):
            self.assertAlmostEqual(integral.update(cost, .05), expected_i)
            self.assertAlmostEqual(pid.update(cost, .05), expected_pid)

    def test_clips_integral_and_output_below_zero(self):
        pid = PIDPenalty(2, .5, 1)
        self.assertEqual(pid.update(0, .05), 0)
        self.assertEqual(pid.integral, 0)
