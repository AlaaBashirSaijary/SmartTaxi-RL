"""Q-Learning vs SARSA on the same environment, same hyper-parameters, several seeds.

Lecture link: both are TD methods; Q-Learning is off-policy (max in the target), SARSA is on-policy
(uses the action that will really be executed). Run: python -m experiments.compare_algorithms
"""
import numpy as np

from agent.q_learning import QLearningAgent
from environment.taxi_env import SmartTaxiEnv
from experiments.evaluate import run_episode
from experiments.train import train

EPISODES, SEEDS = 10_000, (1, 2, 3)


def train_sarsa(episodes, seed, alpha=0.1, gamma=0.95, decay=0.999):
    env = SmartTaxiEnv(seed=seed)
    ag = QLearningAgent(env.num_states, env.NUM_ACTIONS, alpha=alpha, gamma=gamma, epsilon_decay=decay, seed=seed)
    success = []
    for _ in range(episodes):
        s = env.reset()
        a = ag.choose_action(s)
        while True:
            s2, r, term, trunc, info = env.step(a)
            a2 = ag.choose_action(s2)                      # the action that will really be taken next
            target = r + (0.0 if term else gamma * ag.q_table[s2, a2])   # SARSA target
            ag.q_table[s, a] += alpha * (target - ag.q_table[s, a])
            s, a = s2, a2
            if term or trunc:
                break
        ag.decay_epsilon()
        success.append(int(info["success"]))
    return ag, success


def evaluate(ag, n=500):
    env = SmartTaxiEnv()
    ok = steps = 0
    for i in range(n):
        _tot, info = run_episode(env, 10_000 + i, lambda s: ag.choose_action(s, explore=False))
        ok += info["success"]; steps += info["steps"]
    return ok / n, steps / n


if __name__ == "__main__":
    import contextlib, io
    rows = {"Q-Learning": [], "SARSA": []}
    for seed in SEEDS:
        with contextlib.redirect_stdout(io.StringIO()):
            ag_q, log = train(EPISODES, seed=seed, save=False)
        succ_q = np.array([r["success"] for r in log])
        ag_s, succ_s = train_sarsa(EPISODES, seed)
        succ_s = np.array(succ_s)
        for name, ag, succ in (("Q-Learning", ag_q, succ_q), ("SARSA", ag_s, succ_s)):
            ok, st = evaluate(ag)
            rows[name].append((succ[2000:3000].mean(), ok, st))
    print(f"{EPISODES} training episodes, seeds {SEEDS}, alpha=0.1 gamma=0.95 eps 1->0.05")
    print(f"{'algorithm':12s} {'train success @ep2000-3000':>27s} {'greedy test success':>21s} {'avg steps':>10s}")
    for name, v in rows.items():
        a = np.array(v)
        print(f"{name:12s} {a[:,0].mean():27.1%} {a[:,1].mean():21.1%} {a[:,2].mean():10.1f}")
