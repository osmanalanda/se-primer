"""Data tests: the generator is deterministic and the merge script protects against personal data."""
import importlib.util
import pathlib

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, ROOT / path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_generator_is_deterministic_and_shaped():
    gen = load("uret", "data/uret_sentetik.py")
    a, b = gen.generate(50, 42), gen.generate(50, 42)
    assert a == b
    assert len(a) == 150 and {r[1] for r in a} == {"sentetik"} and {r[2] for r in a} == {1, 2, 3}
    assert gen.generate(50, 7) != a


def test_every_row_has_a_source_and_the_dictionary_columns():
    import csv
    with open(ROOT / "data" / "oturumlar.csv", encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh))
    assert list(rows[0].keys()) == ["oturum_id", "kaynak", "sahne_no", "seviye", "karar_suresi_sn", "secim_degistirme",
                                    "ipucu_sayisi", "tutor_mesaj_sayisi", "riskli", "zaman_asimi"]
    assert {r["kaynak"] for r in rows} <= {"gercek", "sentetik"}


def test_merge_script_accepts_a_clean_real_row_and_rejects_bad_ones():
    mrg = load("birlestir", "data/birlestir.py")
    good = {"oturum_id": "gaabbccddeeff", "kaynak": "gercek", "sahne_no": "2", "seviye": "1", "karar_suresi_sn": "12.5",
            "secim_degistirme": "2", "ipucu_sayisi": "0", "tutor_mesaj_sayisi": "1", "riskli": "1", "zaman_asimi": "0"}
    mrg.check(good, "t")
    for field, bad in [("kaynak", "sentetik"), ("karar_suresi_sn", "99"), ("riskli", "2"), ("sahne_no", "4")]:
        with pytest.raises((AssertionError, ValueError)):
            mrg.check({**good, field: bad}, "t")
