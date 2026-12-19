#!/usr/bin/env python
"""Reproducible training with an eval gate (spec.md sections 8-9).

    python train.py

Reads data/oturumlar.csv, builds the 7 features (data/SOZLUK.md), trains scaler + logistic regression with a fixed seed,
checks the acceptance thresholds, converts to ONNX, checks ONNX vs scikit-learn, and only then writes
model/model.onnx and model/config.json. If ANY threshold fails the script exits with an error and publishes nothing.

Options (for testing the gate): --auc-esigi 0.99 raises the AUC threshold.
"""
import argparse
import csv
import hashlib
import json
import pathlib
import platform
import sys

import numpy as np
import onnxruntime as ort
import skl2onnx
import sklearn
from skl2onnx import convert_sklearn
from skl2onnx.common.data_types import FloatTensorType
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.model_selection import GroupKFold, GroupShuffleSplit
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

ROOT = pathlib.Path(__file__).resolve().parent
DATA = ROOT / "data" / "oturumlar.csv"
OUT = ROOT / "model"
SEED = 42
VERSION = "2.1.0"

# ---- Acceptance thresholds: copied from spec.md section 9 (written BEFORE this script existed) ----
MIN_AUC = 0.70
MIN_ACC_GAIN_OVER_BASELINE = 0.05
MAX_ONNX_DIFF = 1e-4
POLICY_THRESHOLD = 0.60  # spec.md section 10: p >= this switches the app to "support mode"

FEATURES = ["seviye", "sahne_no", "onceki_riskli_sayisi", "onceki_ort_karar_suresi_sn",
            "onceki_secim_degistirme", "onceki_ipucu_sayisi", "onceki_tutor_mesaj_sayisi"]


def load_rows(path=DATA):
    with open(path, encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh))
    rows.sort(key=lambda r: (r["oturum_id"], int(r["sahne_no"])))
    return rows


def build_features(rows):
    """One feature vector per row, from the SAME session's earlier rows only (data/SOZLUK.md)."""
    X, y, groups, source = [], [], [], []
    history = {}
    for r in rows:
        h = history.setdefault(r["oturum_id"], [])
        n = len(h)
        X.append([
            float(r["seviye"]), float(r["sahne_no"]),
            float(sum(x["riskli"] for x in h)),
            float(sum(x["sure"] for x in h) / n) if n else 0.0,
            float(sum(x["sec"] for x in h)),
            float(sum(x["ipucu"] for x in h)),
            float(sum(x["tutor"] for x in h)),
        ])
        y.append(int(r["riskli"])); groups.append(r["oturum_id"]); source.append(r["kaynak"])
        h.append({"riskli": int(r["riskli"]), "sure": float(r["karar_suresi_sn"]), "sec": int(r["secim_degistirme"]),
                  "ipucu": int(r["ipucu_sayisi"]), "tutor": int(r["tutor_mesaj_sayisi"])})
    return np.array(X, dtype=np.float64), np.array(y), np.array(groups), np.array(source)


def sha256(path):
    return hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest()


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--auc-esigi", type=float, default=MIN_AUC, help="override the AUC threshold (gate test)")
    args = ap.parse_args(argv)

    rows = load_rows()
    X, y, groups, source = build_features(rows)
    # spec.md section 12: the model only runs where there is behavioural history (scene 2 and 3)
    keep = X[:, 1] >= 2
    X, y, groups, source = X[keep], y[keep], groups[keep], source[keep]
    n_sessions = len(set(groups))
    real_sessions = len(set(groups[source == "gercek"]))

    # session-level split: rows of one session never sit on both sides (no leakage)
    train_idx, test_idx = next(GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=SEED).split(X, y, groups))
    model = Pipeline([("olcek", StandardScaler()), ("lojistik", LogisticRegression(C=1.0, max_iter=1000, random_state=SEED))])
    model.fit(X[train_idx], y[train_idx])

    proba = model.predict_proba(X[test_idx])[:, 1]
    auc = float(roc_auc_score(y[test_idx], proba))
    acc = float(accuracy_score(y[test_idx], (proba >= 0.5).astype(int)))
    majority = int(round(y[train_idx].mean()))
    baseline = float(accuracy_score(y[test_idx], np.full(len(test_idx), majority)))

    cv = []
    for tr, te in GroupKFold(n_splits=5).split(X, y, groups):  # informational stability check (not used for the gate)
        m = Pipeline([("olcek", StandardScaler()), ("lojistik", LogisticRegression(C=1.0, max_iter=1000, random_state=SEED))]).fit(X[tr], y[tr])
        cv.append(roc_auc_score(y[te], m.predict_proba(X[te])[:, 1]))

    real_test = [i for i in range(len(test_idx)) if source[test_idx][i] == "gercek"]
    real_metrics = None
    if len(real_test) >= 30 and len(set(y[test_idx][real_test])) == 2:
        real_metrics = {"n_satir": len(real_test), "auc": float(roc_auc_score(y[test_idx][real_test], proba[real_test]))}

    metrics = {"auc": round(auc, 4), "dogruluk": round(acc, 4), "taban_dogruluk": round(baseline, 4),
               "kazanc": round(acc - baseline, 4), "n_egitim_satir": int(len(train_idx)), "n_test_satir": int(len(test_idx)),
               "n_oturum": int(n_sessions), "n_gercek_oturum": int(real_sessions), "gercek_veri_test": real_metrics,
               "capraz_dogrulama_auc_ort": round(float(np.mean(cv)), 4), "capraz_dogrulama_auc_std": round(float(np.std(cv)), 4)}
    print("metrics:", json.dumps(metrics, ensure_ascii=False))

    failures = []
    if auc < args.auc_esigi: failures.append(f"AUC {auc:.4f} < threshold {args.auc_esigi}")
    if acc - baseline < MIN_ACC_GAIN_OVER_BASELINE: failures.append(f"accuracy gain {acc - baseline:.4f} < {MIN_ACC_GAIN_OVER_BASELINE}")

    # ONNX conversion and check against scikit-learn
    onx = convert_sklearn(model, initial_types=[("girdi", FloatTensorType([None, len(FEATURES)]))],
                          options={LogisticRegression: {"zipmap": False}}, target_opset=17)
    onx.graph.name = "primer_risk"  # skl2onnx uses a random UUID here, which would make the file differ between runs
    sess = ort.InferenceSession(onx.SerializeToString(), providers=["CPUExecutionProvider"])
    out_names = [o.name for o in sess.get_outputs()]
    onnx_p = sess.run(None, {"girdi": X[test_idx].astype(np.float32)})[out_names.index("probabilities")][:, 1]
    diff = float(np.max(np.abs(onnx_p - proba)))
    print(f"onnx vs sklearn max |diff| = {diff:.2e}")
    if diff > MAX_ONNX_DIFF: failures.append(f"ONNX diff {diff:.2e} > {MAX_ONNX_DIFF}")

    if failures:
        print("EVAL GATE FAILED, nothing published:", "; ".join(failures), file=sys.stderr)
        return 1

    OUT.mkdir(exist_ok=True)
    (OUT / "model.onnx").write_bytes(onx.SerializeToString())
    scaler, lr = model.named_steps["olcek"], model.named_steps["lojistik"]
    config = {
        "surum": VERSION,
        "kapsam": "yalnizca sahne_no >= 2 (gecmis davranis olan sahneler), spec.md bolum 12",
        "amac": "Oyuncunun bu karar ekraninda riskli secenegi (B) secme olasiligini tahmin eder.",
        "girdi": {"ad": "girdi", "sekil": [None, len(FEATURES)], "tur": "float32",
                  "ozellikler": [{"sira": i, "ad": f} for i, f in enumerate(FEATURES)]},
        "cikti": {"ad": "probabilities", "sekil": [None, 2], "tur": "float32",
                  "siniflar": ["0:guvenli", "1:riskli"], "kullanilacak": "probabilities[:,1]"},
        "politika": {"destek_modu_esigi": POLICY_THRESHOLD},
        "kabul_esikleri": {"min_auc": MIN_AUC, "min_dogruluk_kazanci": MIN_ACC_GAIN_OVER_BASELINE, "max_onnx_farki": MAX_ONNX_DIFF,
                           "uygulama_python_farki": 1e-4},
        "metrikler": {**metrics, "onnx_sklearn_en_buyuk_fark": diff},
        "egitim": {"tohum": SEED, "ayirma": "oturum bazli GroupShuffleSplit, test %25", "model": "StandardScaler + LogisticRegression(C=1.0)",
                   "katsayilar": [round(float(c), 6) for c in lr.coef_[0]], "kesim": round(float(lr.intercept_[0]), 6)},
        "veri": {"dosya": "data/oturumlar.csv", "sha256": sha256(DATA), "kaynaklar": sorted(set(source.tolist()))},
        "ortam": {"python": platform.python_version(), "scikit-learn": sklearn.__version__, "skl2onnx": skl2onnx.__version__,
                  "onnxruntime": ort.__version__, "numpy": np.__version__},
        "model_sha256": hashlib.sha256((OUT / "model.onnx").read_bytes()).hexdigest(),
    }
    (OUT / "config.json").write_text(json.dumps(config, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("OK: wrote model/model.onnx and model/config.json (all thresholds passed)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
