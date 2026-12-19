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
    return { profile: clone(profile), index: 0, phase: "decision", choices: [], minutes: S.START.minutes, timedOut: false };
  }

  const decision = (state) => S.DECISIONS[state.index];

  /** Hint is shown automatically only to beginners; experienced players get a timer instead (spec section 3). */
  const autoHint = (state) => state.profile.level === "new";
  const hasTimer = (state) => state.profile.level === "exp";

  /** Apply the player's choice. `timedOut` marks the forced B choice after the countdown. */
  function choose(state, optionId, timedOut) {
    if (state.phase !== "decision") throw new Error("not in decision phase");
    const d = decision(state);
    const opt = d.options[optionId];
    if (!opt) throw new Error("unknown option");
    const next = clone(state);
    next.choices.push({ decision: d.id, option: optionId, safe: opt.safe, timedOut: !!timedOut });
    next.minutes += opt.minutes;
    next.phase = "outcome";
    next.timedOut = !!timedOut;
    return next;
  }

  /** Time ran out: the hasty option B is applied (spec K2). */
  const timeoutChoose = (state) => choose(state, "B", true);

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

  const api = { clock, newGame, decision, autoHint, hasTimer, choose, timeoutChoose, advance, ending };
  root.PRIMER = Object.assign(root.PRIMER || {}, { engine: api });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : self);
