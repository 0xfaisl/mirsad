import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt


def plot_roc(curves: dict, path: str) -> str:
    fig, ax = plt.subplots(figsize=(5, 5))
    for label, (fpr, tpr) in curves.items():
        ax.plot(fpr, tpr, label=label)
    ax.plot([0, 1], [0, 1], "k--", alpha=0.3)
    ax.set_xlabel("False-positive rate"); ax.set_ylabel("Recall (TPR)")
    ax.set_title("Recall vs. false-positive rate"); ax.legend()
    fig.tight_layout(); fig.savefig(path, dpi=120); plt.close(fig)
    return path


def plot_tier_lift(learned: dict, baseline: dict, path: str) -> str:
    tiers = sorted(learned)
    x = range(len(tiers)); w = 0.38
    fig, ax = plt.subplots(figsize=(6, 4))
    ax.bar([i - w / 2 for i in x], [baseline[t] for t in tiers], w, label="baseline")
    ax.bar([i + w / 2 for i in x], [learned[t] for t in tiers], w, label="learned")
    ax.set_xticks(list(x)); ax.set_xticklabels([f"Tier {t}" for t in tiers])
    ax.set_ylabel("Recall @ rank-1"); ax.set_title("Adversarial recall by evasion tier (rank-1)"); ax.legend()
    fig.tight_layout(); fig.savefig(path, dpi=120); plt.close(fig)
    return path
