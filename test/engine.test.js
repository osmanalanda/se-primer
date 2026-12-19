"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../docs/js/engine.js");
const S = require("../docs/js/story.js");

const profile = (level = "new", role = "backend", goal = "job") => ({ level, role, goal });

/** Play a game with the given option letters, e.g. "ABA". */
function play(letters, p = profile()) {
  let s = E.newGame(p);
  for (const l of letters) { s = E.choose(s, l, false); s = E.advance(s); }
  return s;
}

test("8 paths: every combination ends, and only the KVKK choice decides the ending (spec K4)", () => {
  let paths = 0;
  for (const a of "AB") for (const b of "AB") for (const c of "AB") {
    const s = play(a + b + c);
    assert.equal(s.phase, "ending");
    const e = E.ending(s);
    assert.equal(e.kind, c === "A" ? "A" : "B", a + b + c);
    paths++;
  }
  assert.equal(paths, 8);
});

test("the safe path reproduces the example ending 08:25 (course example)", () => {
  const e = E.ending(play("AAA"));
  assert.equal(e.title, "08:25 sistem ayakta, veri güvende");
  assert.equal(E.ending(play("AAB")).title, "08:" + String(25 - 3 + 1).padStart(2, "0") + " sistem ayakta ama KVKK ihlali");
});

test("clock formatting, including the hour roll-over; worst path ends at 08:48", () => {
  assert.equal(E.clock(0), "08:00");
  assert.equal(E.clock(75), "09:15");
  assert.equal(E.ending(play("BBB")).clock, "08:48");
});

test("outcome is shown before the next decision (spec K5)", () => {
  let s = E.newGame(profile());
  s = E.choose(s, "A", false);
  assert.equal(s.phase, "outcome");
  assert.throws(() => E.choose(s, "B", false), /decision phase/);
  s = E.advance(s);
  assert.equal(s.phase, "decision");
  assert.equal(s.index, 1);
});

test("every option has 'what' and 'why' texts", () => {
  for (const d of S.DECISIONS) for (const o of Object.values(d.options)) {
    assert.ok(o.what.length > 20 && o.why.length > 20, d.id);
  }
});

test("personalisation (spec K1, K2): beginners get hints, experienced get a timer", () => {
  const n = E.newGame(profile("new")), x = E.newGame(profile("exp"));
  assert.equal(E.autoHint(n), true); assert.equal(E.hasTimer(n), false);
  assert.equal(E.autoHint(x), false); assert.equal(E.hasTimer(x), true);
});

test("timeout applies the hasty option B and records it (spec K2)", () => {
  let s = E.timeoutChoose(E.newGame(profile("exp")));
  assert.deepEqual(s.choices[0], { decision: "arch", option: "B", safe: false, timedOut: true });
  assert.equal(s.timedOut, true);
});

test("invalid profile and unknown option are rejected", () => {
  assert.throws(() => E.newGame({ level: "x", role: "backend", goal: "job" }));
  assert.throws(() => E.choose(E.newGame(profile()), "C", false), /unknown option/);
  assert.throws(() => E.ending(E.newGame(profile())), /not finished/);
});

test("state is not mutated by transitions", () => {
  const s0 = E.newGame(profile());
  const s1 = E.choose(s0, "A", false);
  assert.equal(s0.choices.length, 0);
  assert.notEqual(s0, s1);
});
