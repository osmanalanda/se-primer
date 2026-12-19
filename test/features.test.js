"use strict";
/** Feature parity: the JS featurizer (docs/js/engine.js) must give the same vectors as train.py (data/SOZLUK.md). */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const E = require("../docs/js/engine.js");

const sessions = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "tests", "ozellik_parite.json"), "utf8"));
const config = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "model", "config.json"), "utf8"));

test("engine feature names and order equal the model contract (config.json)", () => {
  assert.deepEqual(E.FEATURE_NAMES, config.girdi.ozellikler.map((f) => f.ad));
});

for (const s of sessions) {
  test(`features of session ${s.oturum_id} match Python for every scene`, () => {
    let state = E.newGame({ level: s.satirlar[0].seviye === "1" ? "exp" : "new", role: "backend", goal: "job" });
    s.satirlar.forEach((row, i) => {
      const got = E.features(state);
      s.beklenen_ozellikler[i].forEach((want, k) => assert.ok(Math.abs(got[k] - want) < 1e-9, `scene ${i + 1} feature ${E.FEATURE_NAMES[k]}: ${got[k]} vs ${want}`));
      state = E.choose(state, row.riskli === "1" ? "B" : "A", row.zaman_asimi === "1", {
        sure: Number(row.karar_suresi_sn), sec: Number(row.secim_degistirme), ipucu: Number(row.ipucu_sayisi), tutor: Number(row.tutor_mesaj_sayisi) });
      state = E.advance(state);
    });
  });
}

test("exported session rows follow the data dictionary and contain no personal columns", () => {
  let state = E.newGame({ level: "new", role: "test", goal: "curious" });
  for (const letter of "ABA") { state = E.choose(state, letter, false, { sure: 7.26, sec: 2, ipucu: 1, tutor: 0 }); state = E.advance(state); }
  const rows = E.sessionRows(state, "gabcdef012345");
  assert.equal(E.CSV_HEADER.length, 10);
  assert.equal(rows.length, 3);
  rows.forEach((r, i) => { assert.equal(r.length, 10); assert.equal(r[1], "gercek"); assert.equal(r[2], i + 1); });
  assert.deepEqual(rows.map((r) => r[8]), [0, 1, 0]);      // riskli: A safe, B risky, A safe
  assert.equal(rows[0][4], "7.3");                          // one decimal
});

test("support mode helper uses the contract threshold", () => {
  assert.equal(E.supportMode(0.6, 0.6), true);
  assert.equal(E.supportMode(0.59, 0.6), false);
  assert.equal(E.supportMode(undefined, 0.6), false);
});

test("the model copy served by the app is identical to the released model (no drift)", () => {
  const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(path.join(__dirname, "..", f))).digest("hex");
  assert.equal(sha("docs/model/model.onnx"), sha("model/model.onnx"));
  assert.equal(sha("docs/model/config.json"), sha("model/config.json"));
  assert.equal(sha("model/model.onnx"), config.model_sha256);
});
