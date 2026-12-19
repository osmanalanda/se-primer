"""Writes tests/ozellik_parite.json: raw rows of 3 sessions + the feature vectors Python (train.py) computes for them.
The Node test (test/features.test.js) replays the rows through docs/js/engine.js and must get the same vectors."""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import train  # noqa: E402

rows = train.load_rows()
X, y, groups, source = train.build_features(rows)
chosen = []
for level in (0, 1):                       # one beginner, one experienced session, plus one with a timeout-like long time
    sid = next(r["oturum_id"] for r in rows if r["seviye"] == str(level) and any(x["oturum_id"] == r["oturum_id"] and x["riskli"] == "1" for x in rows))
    chosen.append(sid)
chosen.append(rows[-1]["oturum_id"])
out = []
for sid in dict.fromkeys(chosen):
    idx = [i for i, r in enumerate(rows) if r["oturum_id"] == sid]
    out.append({"oturum_id": sid, "satirlar": [rows[i] for i in idx], "beklenen_ozellikler": [[round(v, 9) for v in X[i]] for i in idx]})
(ROOT / "tests" / "ozellik_parite.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
print(f"{len(out)} sessions written")
