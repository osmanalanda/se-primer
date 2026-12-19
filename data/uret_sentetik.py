"""Synthetic session generator (seed 42). Writes the 'sentetik' rows of data/oturumlar.csv.

Rules (documented in data/SOZLUK.md and README):
  Each session has a hidden "haste" z ~ N(0,1) and a level (0 new, 1 experienced, 50/50).
  Per scene s = 1..3:
    karar_suresi_sn    = base(level) * exp(-0.35 z) * lognormal(0, 0.35), clipped to [1, 60]   (hasty players decide faster)
                         base = 14 s for beginners, 9 s for experienced
    secim_degistirme   ~ Poisson(max(0.2, 1.6 - 0.6 z))                                         (hasty players switch less)
    ipucu_sayisi       ~ Poisson((0.9 if beginner else 0.3) * exp(-0.4 z))
    tutor_mesaj_sayisi ~ Poisson((0.7 if beginner else 0.3) * exp(-0.3 z))
    riskli             ~ Bernoulli(sigmoid(-0.3 + 1.0 z + 0.35 level - 0.25 [s == 3] + 0.5 * previous_risky_count))
    zaman_asimi        = 1 if experienced and the sampled time exceeded 60 s (then riskli = 1, forced B)
The generator encodes MY assumptions about player behaviour; a model trained on it learns those assumptions, not real players.
"""
import csv
import pathlib
import sys

import numpy as np

SEED = 42
N_SESSIONS = 400
OUT = pathlib.Path(__file__).resolve().parent / "oturumlar.csv"
COLUMNS = ["oturum_id", "kaynak", "sahne_no", "seviye", "karar_suresi_sn", "secim_degistirme",
           "ipucu_sayisi", "tutor_mesaj_sayisi", "riskli", "zaman_asimi"]


def sigmoid(x):
    return 1.0 / (1.0 + np.exp(-x))


def generate(n_sessions=N_SESSIONS, seed=SEED):
    rng = np.random.default_rng(seed)
    rows = []
    for k in range(n_sessions):
        level = int(rng.integers(0, 2))
        z = float(rng.normal())
        prev_risky = 0
        sid = f"s{k:05d}"
        for scene in (1, 2, 3):
            t = (9.0 if level else 14.0) * np.exp(-0.35 * z) * rng.lognormal(0.0, 0.35)
            timeout = int(level == 1 and t > 60.0)
            t = float(min(max(t, 1.0), 60.0))
            switches = int(rng.poisson(max(0.2, 1.6 - 0.6 * z)))
            hints = int(rng.poisson((0.3 if level else 0.9) * np.exp(-0.4 * z)))
            msgs = int(rng.poisson((0.3 if level else 0.7) * np.exp(-0.3 * z)))
            p = sigmoid(-0.3 + 1.0 * z + 0.35 * level - 0.25 * (scene == 3) + 0.5 * prev_risky)
            risky = 1 if timeout else int(rng.random() < p)
            rows.append([sid, "sentetik", scene, level, round(t, 1), switches, hints, msgs, risky, timeout])
            prev_risky += risky
    return rows


def main():
    existing = []
    if OUT.exists():  # keep real rows that were merged earlier
        with OUT.open(encoding="utf-8") as fh:
            existing = [r for r in csv.reader(fh)][1:]
        existing = [r for r in existing if r[1] == "gercek"]
    rows = generate()
    with OUT.open("w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(COLUMNS)
        w.writerows(rows + existing)
    print(f"{len(rows)} synthetic rows ({len(rows) // 3} sessions, seed {SEED}) + {len(existing)} real rows -> {OUT}")


if __name__ == "__main__":
    sys.exit(main())
