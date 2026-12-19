/**
 * UI: renders the three screens (giriş, sahne, son) from the engine state.
 * All dynamic text is inserted with textContent (see el()); no innerHTML with data.
 * URL parameter ?t=<seconds> shortens the experienced-player countdown (used by the E2E tests).
 */
(function () {
  "use strict";
  const P = window.PRIMER;
  const { LEVELS, ROLES, GOALS, START, DECISIONS } = P;
  const E = P.engine, T = P.tutor;
  const app = document.getElementById("app");
  const TIMER_SECONDS = Math.max(1, Number(new URLSearchParams(location.search).get("t")) || 60);

  let state = null;          // engine state
  let profileDraft = {};     // answers on the intro screen
  let timerId = null;
  let tutorLog = [];         // [{who:"me"|"bot", text}]
  let hintLevel = 0;

  /** Element builder: children are strings (as text) or nodes. */
  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === "class") n.className = v;
      else if (k === "on") for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
      else if (v !== false && v != null) n.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids.flat()) if (k != null) n.append(k.nodeType ? k : document.createTextNode(String(k)));
    return n;
  }
  const show = (...nodes) => { stopTimer(); app.replaceChildren(...nodes); };
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }

  // ---------- Screen 1: giriş ----------
  function viewIntro() {
    const q = (key, title, map) => el("div", {},
      el("p", { class: "q" }, title),
      Object.entries(map).map(([id, v]) => el("button", {
        class: "opt", "data-testid": `${key}-${id}`, "aria-pressed": profileDraft[key] === id ? "true" : "false",
        on: { click: () => { profileDraft[key] = id; viewIntro(); } },
      }, typeof v === "string" ? v : v.label)));
    const ready = profileDraft.level && profileDraft.role && profileDraft.goal;
    show(
      el("h1", {}, "SE Primer"),
      el("p", { class: "muted" }, "Kısa bir kriz senaryosunda 3 teknik karar ver, sonucunu gör. Önce üç soru."),
      q("level", "Seviyen", LEVELS), q("role", "Rolün", ROLES), q("goal", "Hedefin", GOALS),
      el("button", { class: "btn primary", "data-testid": "start", disabled: !ready, style: "margin-top:20px", on: { click: startGame } }, "Başla"),
      el("p", { class: "muted", style: "margin-top:20px;font-size:14px" }, "Bu bir eğitim oyunudur. Tüm veriler kurgusaldır, gerçek hasta verisi yoktur."));
  }

  function startGame() {
    state = E.newGame(profileDraft);
    tutorLog = []; hintLevel = 0;
    render();
  }

  // ---------- Screen 2: sahne ----------
  function topBar() {
    return el("div", { class: "bar" },
      el("div", { class: "clock", "data-testid": "clock" }, E.clock(state.minutes)),
      el("div", { class: "progress", "data-testid": "progress" }, `Karar ${state.index + 1}/${DECISIONS.length}`));
  }

  function viewDecision() {
    const d = E.decision(state);
    const nodes = [topBar()];
    if (state.index === 0) {
      nodes.push(el("div", { class: "card", "data-testid": "story" },
        el("p", {}, START.text), el("p", { class: "muted" }, ROLES[state.profile.role].intro)));
    }
    nodes.push(el("h2", {}, d.title), el("p", { "data-testid": "prompt" }, d.prompt));
    if (E.hasTimer(state)) nodes.push(timerNode());
    if (E.autoHint(state)) nodes.push(el("div", { class: "card hint", "data-testid": "auto-hint" }, el("b", {}, "İpucu: "), d.hints[0]));
    for (const [id, o] of Object.entries(d.options)) {
      nodes.push(el("button", { class: "opt", "data-testid": `choose-${id}`, on: { click: () => choose(id, false) } }, `${id}) ${o.label}`));
    }
    nodes.push(tutorBox(d));
    show(...nodes);
    if (E.hasTimer(state)) startCountdown();
  }

  // countdown for experienced players
  let secondsLeft = 0;
  function timerNode() {
    return el("div", {},
      el("div", { class: "muted" }, "Süre: ", el("span", { class: "secs", "data-testid": "secs" }, String(TIMER_SECONDS)), " sn"),
      el("div", { class: "timer", id: "timer", "data-testid": "timer", role: "progressbar", "aria-label": "Kalan süre" }, el("i", { style: "width:100%" })));
  }
  function startCountdown() {
    secondsLeft = TIMER_SECONDS;
    timerId = setInterval(() => {
      secondsLeft -= 1;
      const secs = document.querySelector("[data-testid=secs]"), bar = document.getElementById("timer");
      if (secs) secs.textContent = String(Math.max(secondsLeft, 0));
      if (bar) { bar.firstChild.style.width = Math.max(0, (secondsLeft / TIMER_SECONDS) * 100) + "%"; bar.classList.toggle("low", secondsLeft <= Math.min(10, TIMER_SECONDS / 3)); }
      if (secondsLeft <= 0) choose("B", true);
    }, 1000);
  }

  function choose(optionId, timedOut) {
    stopTimer();
    state = E.choose(state, optionId, timedOut);
    tutorLog = []; hintLevel = 0;
    render();
  }

  // ---------- tutor box ----------
  function tutorBox(d) {
    const log = el("div", { class: "msgs", "data-testid": "tutor-log" },
      tutorLog.map((m) => el("div", { class: "msg " + m.who, "data-testid": "msg-" + m.who }, m.text)));
    const input = el("input", { type: "text", "data-testid": "tutor-input", placeholder: "Tutor'a sor…", "aria-label": "Tutor'a sor", maxlength: "300" });
    const ask = (text) => {
      const r = T.respond({ decisionId: d.id, message: text, hintLevel });
      hintLevel = r.hintLevel;
      tutorLog.push({ who: "me", text }, { who: "bot", text: r.text });
      viewDecisionKeepTimer();
    };
    return el("div", { class: "card tutor", "data-testid": "tutor" },
      el("b", {}, "Tutor"), el("p", { class: "muted", style: "margin:4px 0" }, "Cevabı söylemez, soru sorar."), log,
      el("form", { class: "row", on: { submit: (e) => { e.preventDefault(); const v = input.value.trim(); if (v) ask(v); } } },
        input, el("button", { class: "btn small", type: "submit", "data-testid": "tutor-send" }, "Gönder"),
        el("button", { class: "btn small", type: "button", "data-testid": "tutor-hint", on: { click: () => ask("İpucu") } }, "İpucu")));
  }
  /** Re-render the decision screen but keep the running countdown value. */
  function viewDecisionKeepTimer() {
    const keep = secondsLeft;
    viewDecision();
    if (E.hasTimer(state)) { secondsLeft = keep; const s = document.querySelector("[data-testid=secs]"); if (s) s.textContent = String(keep); }
  }

  // ---------- outcome ----------
  function viewOutcome() {
    const d = E.decision(state);
    const c = state.choices[state.choices.length - 1];
    const o = d.options[c.option];
    show(topBar(), el("h2", {}, d.title),
      c.timedOut ? el("div", { class: "card danger", "data-testid": "timeout-note" }, "Süre doldu, B uygulandı.") : null,
      el("p", {}, `Seçimin: ${c.option}) ${o.label}`),
      el("div", { class: "card " + (c.safe ? "good" : "warn"), "data-testid": "what" }, el("b", {}, "Ne oldu: "), o.what),
      el("div", { class: "card", "data-testid": "why" }, el("b", {}, "Neden oldu: "), o.why),
      el("button", { class: "btn primary", "data-testid": "next", on: { click: () => { state = E.advance(state); hintLevel = 0; tutorLog = []; render(); } } },
        state.index + 1 >= DECISIONS.length ? "Sonucu gör" : "Devam"));
  }

  // ---------- Screen 3: son ----------
  function viewEnding() {
    const e = E.ending(state);
    show(el("div", { class: "bar" }, el("div", { class: "clock" }, e.clock), el("div", { class: "progress" }, "Son")),
      el("div", { class: "ending-title " + (e.kind === "A" ? "good" : "bad"), "data-testid": "ending-title", "data-ending": e.kind }, e.title),
      el("div", { class: "card" }, e.decisions.map((x) => el("p", { "data-testid": "decision-summary" },
        el("b", {}, x.title + ": "), x.label + " ", el("span", { class: "badge " + (x.safe ? "safe" : "risky") }, x.safe ? "Güvenli" : "Riskli"),
        x.timedOut ? " (süre doldu)" : "", x.redo ? el("span", { class: "muted" }, " · Ne yapardın: " + x.redo) : null))),
      el("div", { class: "card", "data-testid": "goal-line" }, e.goalLine),
      el("button", { class: "btn primary", "data-testid": "replay", on: { click: () => { state = null; profileDraft = {}; viewIntro(); } } }, "Yeniden oyna"));
  }

  function render() { ({ decision: viewDecision, outcome: viewOutcome, ending: viewEnding })[state.phase](); }
  viewIntro();
})();
