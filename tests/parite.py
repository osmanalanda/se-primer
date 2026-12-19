#!/usr/bin/env python
"""Test oracle: the SECOND consumer of model/model.onnx (Python + onnxruntime).

    python tests/parite.py            writes tests/parite.json (5 reference inputs and the probabilities Python gives)
    python tests/parite.py --kontrol  checks that tests/parite.json still matches the current model (exit 1 if not)

The browser (onnxruntime-web) must reproduce these probabilities within 1e-4 (Cypress: e2e/cypress/e2e/parite.cy.js).
The reference inputs are fixed on purpose: they cover both sides of the policy threshold and both levels.
"""
import hashlib
import json
import pathlib
import sys

import numpy as np
import onnxruntime as ort

ROOT = pathlib.Path(__file__).resolve().parents[1]
MODEL = ROOT / "model" / "model.onnx"
CONFIG = ROOT / "model" / "config.json"
OUT = ROOT / "tests" / "parite.json"
TOLERANCE = 1e-4

# order: seviye, sahne_no, onceki_riskli_sayisi, onceki_ort_karar_suresi_sn, onceki_secim_degistirme, onceki_ipucu_sayisi, onceki_tutor_mesaj_sayisi
REFERENCE = [
    {"ad": "yeni baslayan, 2. sahne, temiz gecmis", "girdi": [0, 2, 0, 12.0, 1, 1, 0]},
    {"ad": "K6 oyuncu B: deneyimli, 30 sn dusundu, 4 kez secim degistirdi, guvenli secti", "girdi": [1, 2, 0, 30.0, 4, 0, 0]},
    {"ad": "K6 oyuncu A: deneyimli, 3 sn, tereddutsuz, riskli secti", "girdi": [1, 2, 1, 3.0, 0, 0, 0]},
    {"ad": "yeni baslayan, 3. sahne, iki riskli, cok ipucu", "girdi": [0, 3, 2, 18.0, 5, 3, 2]},
    {"ad": "deneyimli, 3. sahne, iki riskli, acele", "girdi": [1, 3, 2, 4.0, 1, 0, 0]},
]


def predict(inputs):
    sess = ort.InferenceSession(str(MODEL), providers=["CPUExecutionProvider"])
    cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
    names = [o.name for o in sess.get_outputs()]
    out = sess.run(None, {cfg["girdi"]["ad"]: np.array(inputs, dtype=np.float32)})
    return out[names.index(cfg["cikti"]["ad"])][:, 1]


def build():
    probs = predict([r["girdi"] for r in REFERENCE])
    threshold = json.loads(CONFIG.read_text(encoding="utf-8"))["politika"]["destek_modu_esigi"]
    return {
        "aciklama": "Python (onnxruntime) is the oracle. Browser output must be within `tolerans` of `p_python`.",
        "tolerans": TOLERANCE,
        "model_sha256": hashlib.sha256(MODEL.read_bytes()).hexdigest(),
        "ozellik_sirasi": json.loads(CONFIG.read_text(encoding="utf-8"))["girdi"]["ozellikler"] and [f["ad"] for f in json.loads(CONFIG.read_text(encoding="utf-8"))["girdi"]["ozellikler"]],
        "ornekler": [{"ad": r["ad"], "girdi": r["girdi"], "p_python": round(float(p), 8), "destek_modu": bool(p >= threshold)} for r, p in zip(REFERENCE, probs)],
    }


def main():
    fresh = build()
    if "--kontrol" in sys.argv:
        saved = json.loads(OUT.read_text(encoding="utf-8"))
        same = saved["model_sha256"] == fresh["model_sha256"] and all(abs(a["p_python"] - b["p_python"]) < 1e-9 for a, b in zip(saved["ornekler"], fresh["ornekler"]))
        print("parite.json matches the current model" if same else "parite.json is STALE: run python tests/parite.py")
        return 0 if same else 1
    OUT.write_text(json.dumps(fresh, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    for e in fresh["ornekler"]:
        print(f'{e["p_python"]:.6f}  destek={e["destek_modu"]!s:5}  {e["ad"]}')
    return 0


if __name__ == "__main__":
    sys.exit(main())
