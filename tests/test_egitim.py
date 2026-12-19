"""Training tests: reproducibility and the eval gate (spec.md sections 8-9)."""
import hashlib
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
MODEL = ROOT / "model" / "model.onnx"
CONFIG = ROOT / "model" / "config.json"


def train(*args):
    return subprocess.run([sys.executable, "train.py", *args], cwd=ROOT, capture_output=True, text=True)


def test_training_is_reproducible():
    """Same data + same seed + same library versions -> identical metrics and an identical model file."""
    first = train()
    assert first.returncode == 0, first.stderr
    m1, h1 = json.loads(CONFIG.read_text(encoding="utf-8"))["metrikler"], hashlib.sha256(MODEL.read_bytes()).hexdigest()
    second = train()
    assert second.returncode == 0, second.stderr
    m2, h2 = json.loads(CONFIG.read_text(encoding="utf-8"))["metrikler"], hashlib.sha256(MODEL.read_bytes()).hexdigest()
    assert m1 == m2
    assert h1 == h2


def test_gate_stops_and_publishes_nothing_when_threshold_not_met():
    before = hashlib.sha256(MODEL.read_bytes()).hexdigest(), CONFIG.read_text(encoding="utf-8")
    r = train("--auc-esigi", "0.99")
    assert r.returncode != 0
    assert "EVAL GATE FAILED" in r.stderr
    after = hashlib.sha256(MODEL.read_bytes()).hexdigest(), CONFIG.read_text(encoding="utf-8")
    assert before == after, "a failed gate must not touch the published artifact"


def test_config_is_a_usable_contract():
    cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
    assert [f["ad"] for f in cfg["girdi"]["ozellikler"]] == [
        "seviye", "sahne_no", "onceki_riskli_sayisi", "onceki_ort_karar_suresi_sn",
        "onceki_secim_degistirme", "onceki_ipucu_sayisi", "onceki_tutor_mesaj_sayisi"]
    assert cfg["cikti"]["ad"] == "probabilities" and cfg["politika"]["destek_modu_esigi"] == 0.6
    assert cfg["metrikler"]["auc"] >= cfg["kabul_esikleri"]["min_auc"]
    assert cfg["metrikler"]["onnx_sklearn_en_buyuk_fark"] <= cfg["kabul_esikleri"]["max_onnx_farki"]
    assert cfg["model_sha256"] == hashlib.sha256(MODEL.read_bytes()).hexdigest()
