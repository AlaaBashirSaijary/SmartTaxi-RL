"""Does epsilon matter here? Q-Learning with different exploration settings (3 seeds, 10000 episodes).
Run: python -m experiments.epsilon_effect
"""
import numpy as np

from agent.q_learning import QLearningAgent
from environment.taxi_env import SmartTaxiEnv
from experiments.evaluate import run_episode

CONFIGS = [("eps = 0 always (never explore)", 0.0, 0.0, 1.0),
           ("eps = 0.05 always", 0.05, 0.05, 1.0),
           ("eps = 1 always (pure random behaviour)", 1.0, 1.0, 1.0),
           ("eps 1 -> 0.05 decaying (ours)", 1.0, 0.05, 0.999)]


def run(eps0, eps_min, decay, seed, episodes=10_000):
    env = SmartTaxiEnv(seed=seed)
    ag = QLearningAgent(env.num_states, env.NUM_ACTIONS, epsilon=eps0, min_epsilon=eps_min,
                        epsilon_decay=decay, seed=seed)
    for _ in range(episodes):
        s = env.reset()
        while True:
            a = ag.choose_action(s)
            s2, r, term, trunc, _ = env.step(a)
            ag.update(s, a, r, s2, term)
            s = s2
            if term or trunc:
                break
        ag.decay_epsilon()
    ev, ok, steps = SmartTaxiEnv(), 0, 0
    for i in range(500):
        _t, info = run_episode(ev, 10_000 + i, lambda s: ag.choose_action(s, explore=False))
        ok += info["success"]; steps += info["steps"]
    return ok / 500, steps / 500


if __name__ == "__main__":
    for name, e0, emin, dec in CONFIGS:
        r = np.array([run(e0, emin, dec, seed) for seed in (1, 2, 3)])
        print(f"{name:42s} test success {r[:, 0].mean():6.1%}  avg steps {r[:, 1].mean():6.1f}")
