"""Merge real sessions downloaded from the app (data collection mode, ?topla=1) into data/oturumlar.csv.

Usage: put the downloaded files in data/gercek/ and run  python data/birlestir.py
Checks: exact column set, kaynak == gercek, 3 rows per session, no duplicate session id, numeric ranges.
Nothing personal is accepted: any extra column makes the file be rejected.
"""
import csv
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
MAIN = HERE / "oturumlar.csv"
COLUMNS = ["oturum_id", "kaynak", "sahne_no", "seviye", "karar_suresi_sn", "secim_degistirme",
           "ipucu_sayisi", "tutor_mesaj_sayisi", "riskli", "zaman_asimi"]


def check(row, source):
    assert row["kaynak"] == "gercek", f"{source}: kaynak must be 'gercek'"
    assert row["sahne_no"] in ("1", "2", "3"), f"{source}: bad sahne_no"
    assert row["seviye"] in ("0", "1") and row["riskli"] in ("0", "1") and row["zaman_asimi"] in ("0", "1"), f"{source}: bad flag"
    assert 0 <= float(row["karar_suresi_sn"]) <= 60, f"{source}: karar_suresi_sn out of range"
    for k in ("secim_degistirme", "ipucu_sayisi", "tutor_mesaj_sayisi"):
        assert 0 <= int(row[k]) <= 200, f"{source}: {k} out of range"


def main():
    with MAIN.open(encoding="utf-8") as fh:
        base = list(csv.DictReader(fh))
    known = {r["oturum_id"] for r in base}
    added, rejected = 0, 0
    for f in sorted((HERE / "gercek").glob("*.csv")):
        with f.open(encoding="utf-8") as fh:
            reader = csv.DictReader(fh)
            if reader.fieldnames != COLUMNS:
                print(f"REJECTED {f.name}: columns differ from the data dictionary (personal data?)"); rejected += 1; continue
            rows = list(reader)
        try:
            for r in rows: check(r, f.name)
            ids = {r["oturum_id"] for r in rows}
            assert len(ids) == 1 and len(rows) == 3, f"{f.name}: expected exactly one session with 3 rows"
            assert not (ids & known), f"{f.name}: session id already merged"
        except (AssertionError, ValueError) as e:
            print("REJECTED", e); rejected += 1; continue
        base += rows; known |= ids; added += 1
    with MAIN.open("w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=COLUMNS); w.writeheader(); w.writerows(base)
    real = len({r["oturum_id"] for r in base if r["kaynak"] == "gercek"})
    print(f"merged {added} session file(s), rejected {rejected}. Real sessions in oturumlar.csv: {real}")
    return 1 if rejected else 0


if __name__ == "__main__":
    sys.exit(main())
