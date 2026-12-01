"""Draws the cover illustration: the real city map with a trained agent's route (greedy policy)."""
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Circle, Rectangle
from PIL import Image, ImageDraw

from agent.q_learning import QLearningAgent
from environment.taxi_env import SmartTaxiEnv

env = SmartTaxiEnv()
agent = QLearningAgent(env.num_states, env.NUM_ACTIONS)
agent.load("results/q_table.npz")
s = env.reset(pickup=1, dest=2, start=(4, 5))
path, pick_at = [env.taxi], None
while not env.done:
    was = env.onboard
    s, *_ = env.step(agent.choose_action(s, explore=False))
    path.append(env.taxi)
    if env.onboard and not was:
        pick_at = len(path) - 1
c = env.city
BG, ROAD, BUILD, GOLD, ORANGE, GREEN, BLUE = "#0B2231", "#143247", "#2B4E66", "#F2B705", "#E8743B", "#2EA05A", "#4FB3D9"

fig, ax = plt.subplots(figsize=(6.5, 7.0), dpi=200)
fig.patch.set_facecolor(BG); ax.set_facecolor(BG)
for x in range(c.WIDTH):
    for y in range(c.HEIGHT):
        ax.add_patch(FancyBboxPatch((x + .06, y + .06), .88, .88, boxstyle="round,pad=0,rounding_size=.12", fc=ROAD, ec="none"))
for (x, y) in c.OBSTACLES:
    ax.add_patch(FancyBboxPatch((x + .06, y + .06), .88, .88, boxstyle="round,pad=0,rounding_size=.12", fc=BUILD, ec="none"))
    ax.add_patch(Rectangle((x + .3, y + .3), .4, .4, fc="#3E6783", ec="none"))
for i, (x, y) in enumerate(c.PICKUP_POINTS):
    on = i == 1
    ax.add_patch(Circle((x + .5, y + .5), .3, fc=GREEN if on else "#1E6B45", ec="white" if on else "none", lw=2))
    ax.text(x + .5, y + .52, f"P{i}", ha="center", va="center", color="white", fontsize=9, weight="bold")
for i, (x, y) in enumerate(c.DESTINATIONS):
    on = i == 2
    ax.add_patch(FancyBboxPatch((x + .2, y + .2), .6, .6, boxstyle="round,pad=0,rounding_size=.1", fc=BLUE if on else "#2A6A85", ec="white" if on else "none", lw=2))
    ax.text(x + .5, y + .52, f"D{i}", ha="center", va="center", color="white", fontsize=9, weight="bold")
pts = np.array(path) + .5
for i in range(1, len(pts)):
    col = GOLD if (pick_at is not None and i > pick_at) else ORANGE
    ax.plot(pts[i - 1:i + 1, 0], pts[i - 1:i + 1, 1], color=col, lw=9, alpha=.18, solid_capstyle="round")
    ax.annotate("", xy=pts[i], xytext=pts[i - 1], arrowprops=dict(arrowstyle="-|>", color=col, lw=3, shrinkA=2, shrinkB=2, mutation_scale=16))
tx, ty = pts[0]
ax.add_patch(FancyBboxPatch((tx - .3, ty - .2), .6, .4, boxstyle="round,pad=0,rounding_size=.1", fc=GOLD, ec="#0B2231", lw=2, zorder=6))
ax.add_patch(Rectangle((tx - .12, ty - .13), .24, .1, fc="#0B2231", zorder=7))
ax.set_xlim(0, c.WIDTH); ax.set_ylim(c.HEIGHT, 0); ax.set_aspect("equal"); ax.axis("off")
fig.subplots_adjust(0, 0, 1, 1)
fig.savefig("presentation/cover_raw.png", facecolor=BG)

im = Image.open("presentation/cover_raw.png").convert("RGBA")
mask = Image.new("L", im.size, 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1], radius=60, fill=255)
im.putalpha(mask)
im.save("presentation/cover.png")
print(im.size, "route steps:", len(path) - 1, "success:", env.success)
