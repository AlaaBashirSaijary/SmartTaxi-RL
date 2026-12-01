"""Static chart images for the deck (images render everywhere, unlike native charts in some viewers)."""
import arabic_reshaper
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from bidi.algorithm import get_display

ar = lambda t: get_display(arabic_reshaper.reshape(t))
plt.rcParams["font.family"] = "DejaVu Sans"
BLUE, ORANGE, GRAY = "#1F6F8B", "#E8743B", "#8A8F98"

def clean(ax):
    ax.spines[["top", "right"]].set_visible(False); ax.grid(alpha=.25)

# Q after n updates toward target 33 (alpha 0.1)
q = [0.0]
for _ in range(10):
    q.append(q[-1] + 0.1 * (33 - q[-1]))
fig, ax = plt.subplots(figsize=(4.45, 3.2), dpi=200)
ax.plot(range(11), q, color=BLUE, lw=3, marker="o", ms=6)
ax.axhline(33, color=ORANGE, ls="--", lw=2)
ax.text(10, 33.8, "target = 33", color=ORANGE, ha="right", fontsize=11, weight="bold")
for n in (1, 2, 3):
    ax.annotate(f"{q[n]:.2f}", (n, q[n]), textcoords="offset points", xytext=(8, -14), fontsize=10, color=BLUE, weight="bold")
ax.set_ylim(0, 38); ax.set_xlabel("number of updates n", fontsize=10); ax.set_ylabel("Q value", fontsize=10)
clean(ax); fig.tight_layout(); fig.savefig("presentation/chart_q_example.png", facecolor="white"); plt.close(fig)

# epsilon schedule
n = np.arange(0, 4001)
eps = np.maximum(0.05, 0.999 ** n)
fig, ax = plt.subplots(figsize=(6.3, 3.4), dpi=200)
ax.plot(n, eps, color=ORANGE, lw=3)
for k, lab in ((0, "ε = 1"), (1000, "ε = 0.37"), (3000, "ε = 0.05")):
    ax.scatter([k], [max(0.05, 0.999 ** k)], color=BLUE, zorder=5)
    ax.annotate(lab, (k, max(0.05, 0.999 ** k)), textcoords="offset points", xytext=(10, 8), fontsize=11, color=BLUE, weight="bold")
ax.set_xlabel("training episode", fontsize=10); ax.set_ylabel("epsilon", fontsize=11); ax.set_ylim(0, 1.08)
clean(ax); fig.tight_layout(); fig.savefig("presentation/chart_epsilon.png", facecolor="white"); plt.close(fig)
print("ok", [round(x, 2) for x in q[:4]])
