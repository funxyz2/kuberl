"""Stooke et al. (ICML 2020), Algorithm 2. The cost is supplied by the caller."""

from dataclasses import dataclass


@dataclass
class PIDPenalty:
    kp: float
    ki: float
    kd: float
    integral: float = 0.0
    previous_cost: float = 0.0

    def update(self, cost: float, budget: float) -> float:
        error = cost - budget
        derivative = max(0.0, cost - self.previous_cost)
        self.integral = max(0.0, self.integral + error)
        self.previous_cost = cost
        return max(0.0, self.kp * error + self.ki * self.integral + self.kd * derivative)
