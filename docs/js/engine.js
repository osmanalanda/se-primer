/**
 * Game state machine (pure functions, no DOM). See spec.md section 4.
 * Phases: "decision" -> "outcome" -> next decision ... -> "ending".
 */
(function (root) {
  "use strict";
  const S = typeof require !== "undefined" ? require("./story.js") : root.PRIMER;

  const BASE_MINUTES = 8 * 60; // 08:00
  const clone = (x) => JSON.parse(JSON.stringify(x));

  /** Minutes since 08:00 -> "HH:MM". */
  function clock(minutes) {
    const t = BASE_MINUTES + minutes;
    return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
  }

  /** profile = { level: "new"|"exp", role: "backend"|"frontend"|"test", goal: "interview"|"job"|"curious" } */
  function newGame(profile) {
    if (!S.LEVELS[profile.level] || !S.ROLES[profile.role] || !S.GOALS[profile.goal]) throw new Error("invalid profile");
    return { profile: clone(profile), index: 0, phase: "decision", choices: [], behavior: [], minutes: S.START.minutes, timedOut: false };
  }

  const decision = (state) => S.DECISIONS[state.index];

  /** Hint is shown automatically only to beginners; experienced players get a timer instead (spec section 3). */
  const autoHint = (state) => state.profile.level === "new";
  const hasTimer = (state) => state.profile.level === "exp";

  const round1 = (x) => Math.round((Number(x) || 0) * 10) / 10;
  const count = (x) => Math.max(0, Math.round(Number(x) || 0));

  /** Apply the player's choice. `timedOut` marks the forced B choice after the countdown.
   *  `behavior` = what the player did on this screen: { sure, sec, ipucu, tutor } (see data/SOZLUK.md). */
  function choose(state, optionId, timedOut, behavior) {
    if (state.phase !== "decision") throw new Error("not in decision phase");
    const d = decision(state);
    const opt = d.options[optionId];
    if (!opt) throw new Error("unknown option");
    const next = clone(state);
    next.choices.push({ decision: d.id, option: optionId, safe: opt.safe, timedOut: !!timedOut });
    const b = behavior || {};
    next.behavior.push({ sure: Math.min(60, round1(b.sure)), sec: count(b.sec), ipucu: count(b.ipucu), tutor: count(b.tutor) });
    next.minutes += opt.minutes;
    next.phase = "outcome";
    next.timedOut = !!timedOut;
    return next;
  }

  /** Time ran out: the hasty option B is applied (spec K2). */
  const timeoutChoose = (state, behavior) => choose(state, "B", true, behavior);

  /** "Devam": next decision, or the ending after the last outcome. */
  function advance(state) {
    if (state.phase !== "outcome") throw new Error("not in outcome phase");
    const next = clone(state);
    next.timedOut = false;
    if (state.index + 1 >= S.DECISIONS.length) { next.phase = "ending"; return next; }
    next.index += 1;
    next.phase = "decision";
    return next;
  }

  /** Ending depends only on the KVKK decision (spec section 4). */
  function ending(state) {
    if (state.phase !== "ending") throw new Error("game not finished");
    const kvkk = state.choices.find((c) => c.decision === "kvkk");
    const good = kvkk.option === "A";
    const time = clock(state.minutes);
    return {
      kind: good ? "A" : "B",
      title: good ? time + " sistem ayakta, veri güvende" : time + " sistem ayakta ama KVKK ihlali",
      clock: time,
      decisions: state.choices.map((c) => {
        const d = S.DECISIONS.find((x) => x.id === c.decision);
        return { title: d.title, label: d.options[c.option].label, safe: c.safe, redo: c.safe ? null : d.options[c.option].redo, timedOut: c.timedOut };
      }),
      goalLine: S.GOALS[state.profile.goal].line,
    };
  }

  // ---------- model input (spec.md section 8, data/SOZLUK.md) ----------
  const FEATURE_NAMES = ["seviye", "sahne_no", "onceki_riskli_sayisi", "onceki_ort_karar_suresi_sn",
    "onceki_secim_degistirme", "onceki_ipucu_sayisi", "onceki_tutor_mesaj_sayisi"];

  /** The 7 model inputs, from the decisions made BEFORE the current screen. Same definition as train.py. */
  function features(state) {
    const prev = state.behavior, n = prev.length;
    const sum = (k) => prev.reduce((a, b) => a + b[k], 0);
    return [
      state.profile.level === "exp" ? 1 : 0,
      state.index + 1,
      state.choices.filter((c) => !c.safe).length,
      n ? sum("sure") / n : 0,
      sum("sec"), sum("ipucu"), sum("tutor"),
    ];
  }

  /** The model only runs where there is behavioural history: scene 2 and 3 (spec.md section 12). */
  const modelApplies = (state) => state.index >= 1;

  /** Support mode (spec.md section 10): the probability of a risky choice reached the policy threshold. */
  const supportMode = (p, threshold) => typeof p === "number" && p >= threshold;

  /** Rows for the downloadable data file (data collection mode). id = random session id, no personal data. */
  function sessionRows(state, id) {
    return state.choices.map((c, i) => [id, "gercek", i + 1, state.profile.level === "exp" ? 1 : 0,
      state.behavior[i].sure.toFixed(1), state.behavior[i].sec, state.behavior[i].ipucu, state.behavior[i].tutor,
      c.safe ? 0 : 1, c.timedOut ? 1 : 0]);
  }
  const CSV_HEADER = ["oturum_id", "kaynak", "sahne_no", "seviye", "karar_suresi_sn", "secim_degistirme", "ipucu_sayisi", "tutor_mesaj_sayisi", "riskli", "zaman_asimi"];

  const api = { clock, newGame, decision, autoHint, hasTimer, choose, timeoutChoose, advance, ending,
    FEATURE_NAMES, features, modelApplies, supportMode, sessionRows, CSV_HEADER };
  root.PRIMER = Object.assign(root.PRIMER || {}, { engine: api });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : self);
