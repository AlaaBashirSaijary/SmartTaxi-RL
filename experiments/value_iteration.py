"""Value Iteration on the SmartTaxi MDP (uses the TRUE model) and a check of the learned Q-Learning table.

Lecture link: Value Iteration needs T and R. Q-Learning does not. Here we compute Q* with the
true model (the simulator) and compare it with the table that Q-Learning learned from samples only.
Run: python -m experiments.value_iteration
"""
from pathlib import Path

import numpy as np

from environment.taxi_env import SmartTaxiEnv

RESULTS = Path(__file__).resolve().parents[1] / "results"
GAMMA = 0.95


def build_model(env):
    """Deterministic model: next state, reward and terminal flag for every (s, a)."""
    n, A = env.num_states, env.NUM_ACTIONS
    nxt, rew, term = np.zeros((n, A), int), np.zeros((n, A)), np.zeros((n, A), bool)
    valid = np.zeros(n, bool)
    for s in range(n):
        x, y, p, d, b = env.decode(s)
        if not env.city.is_free(x, y):
            continue                                   # taxi cannot stand on an obstacle
        valid[s] = True
        for a in range(A):
            env.taxi, env.pickup, env.dest, env.onboard = (x, y), p, d, b
            env.steps, env.done, env.success, env.collisions = 0, False, False, 0
            s2, r, t, _tr, _ = env.step(a)
            nxt[s, a], rew[s, a], term[s, a] = s2, r, t
    return nxt, rew, term, valid


def value_iteration(nxt, rew, term, valid, gamma=GAMMA, tol=1e-9):
    V = np.zeros(len(valid))
    for k in range(1, 10_000):
        Q = rew + gamma * (~term) * V[nxt]             # V_{k+1}(s) = max_a [ R + gamma * V_k(s') ]
        V_new = np.where(valid, Q.max(axis=1), 0.0)
        delta = np.abs(V_new - V).max()
        V = V_new
        if delta < tol:
            return Q, V, k
    return Q, V, k


if __name__ == "__main__":
    env = SmartTaxiEnv()
    nxt, rew, term, valid = build_model(env)
    Q_star, V_star, iters = value_iteration(nxt, rew, term, valid)
    print(f"Value Iteration converged after {iters} iterations over {valid.sum()} valid states")

    learned = np.load(RESULTS / "q_table.npz")["q_table"]
    a_learned = learned.argmax(axis=1)
    optimal = Q_star[np.arange(len(valid)), a_learned] >= V_star - 1e-6
    print(f"Q-Learning greedy action is optimal in {optimal[valid].mean():.1%} of the valid states")
    print(f"Mean |Q_learned - Q*| on valid states, best action: "
          f"{np.abs(learned.max(axis=1) - V_star)[valid].mean():.3f}")
    s0 = env.encode(0, 0, 0, 0, 0)
    print(f"Example state (taxi at P0, passenger P0->D0): Q*(Pickup) = {Q_star[s0, 4]:.3f}, learned = {learned[s0, 4]:.3f}")
