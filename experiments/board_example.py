"""A tiny Q-Learning example that can be done by hand on the board (3 cells, 2 actions).

Corridor:  [ s0 ] --- [ s1 ] --- [ GOAL ]      actions: L (left), R (right)
Rewards:   every move -1, the move that reaches the GOAL gives +10 (GOAL is terminal)
Settings:  alpha = 0.5, gamma = 0.9, Q starts at 0
Run:       python -m experiments.board_example
"""
ALPHA, GAMMA = 0.5, 0.9
ACTIONS = ["L", "R"]
Q = {0: [0.0, 0.0], 1: [0.0, 0.0]}          # rows: s0, s1 ; columns: L, R  (GOAL has no row)


def move(s, a):
    """Returns (next_state, reward, terminal). Next state 2 = GOAL."""
    nxt = max(0, s - 1) if a == 0 else s + 1        # L: left (stay at the wall), R: right
    if nxt == 2:
        return 2, 10, True
    return nxt, -1, False


def update(s, a, verbose=True):
    s2, r, terminal = move(s, a)
    best_next = 0.0 if terminal else max(Q[s2])
    target = r + GAMMA * best_next
    old = Q[s][a]
    new = old + ALPHA * (target - old)
    if verbose:
        fut = "0 (terminal)" if terminal else f"{GAMMA} x {best_next:g}"
        print(f"  (s{s}, {ACTIONS[a]}): r = {r:+d}, next = {'GOAL' if terminal else 's' + str(s2)}, "
              f"target = {r} + {fut} = {target:g}")
        print(f"        Q = {old:g} + {ALPHA} x ({target:g} - {old:g}) = {new:g}")
    Q[s][a] = new
    return s2, terminal


def show(title):
    print(f"  Q-table {title}:   s0: L={Q[0][0]:g}  R={Q[0][1]:g}   |   s1: L={Q[1][0]:g}  R={Q[1][1]:g}")


episodes = [
    ("Episode 1: R, R", [0, 1, 1]),     # (first state, then actions...) -> start at s0
    ("Episode 2: L, R, R  (first move bumps the wall)", [0, 0, 1, 1]),
    ("Episode 3: R, R", [0, 1, 1]),
]
for title, plan in episodes:
    print(f"\n{title}")
    s = plan[0]
    for a in plan[1:]:
        s, done = update(s, a)
    show("after the episode")

# keep training with the same path to show convergence
for _ in range(60):
    s = 0
    for a in (1, 1):
        s, _done = update(s, a, verbose=False)
print("\nAfter 60 more episodes of R, R:")
show("(converging)")
print("  Exact optimal values: Q(s1,R)=10, Q(s0,R)=-1+0.9x10=8")
