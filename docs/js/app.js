/**
 * UI: renders the three screens (giriş, sahne, son) from the engine state, and applies the model's decision.
 * All dynamic text is inserted with textContent (see el()); no innerHTML with data.
 * URL parameters: ?t=<seconds> shortens the experienced-player countdown (E2E tests),
 *                 ?topla=1 is the Data Collection Mode (model off, CSV download at the end).
 */
(function () {
  "use strict";
  const P = window.PRIMER;
  const { LEVELS, ROLES, GOALS, START, DECISIONS } = P;
  const E = P.engine, T = P.tutor, M = P.model;
  const app = document.getElementById("app");
  const params = new URLSearchParams(location.search);
  const TIMER_SECONDS = Math.max(1, Number(params.get("t")) || 60);
  const COLLECT = params.has("topla");

  let state = null;          // engine state
  let profileDraft = {};     // answers on the intro screen
  let timerId = null;
  let tutorLog = [];         // [{who:"me"|"bot", text}]
  let hintLevel = 0;
  let pred = { status: "none" };   // model decision for the current screen: none | off | ok | error
  let track = null;          // behaviour on the current screen: { t0, sec, last, ipucu, tutor }
  let renderToken = 0;       // guards against late async results after the screen changed
  let sessionId = null;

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
    if (!COLLECT) M.load().catch(() => {});   // warm up the model while the player answers the questions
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
      COLLECT ? el("div", { class: "card warn", "data-cy": "topla" }, el("b", {}, "Veri Toplama Modu. "),
        "Model kapalı. Oyun sonunda yalnızca davranış sayıları (süre, tereddüt, ipucu) ve rastgele bir oturum kimliği içeren bir dosya indirebilirsin. Ad, e-posta, cihaz kimliği, konum veya yazdığın metinler kaydedilmez.") : null,
      q("level", "Seviyen", LEVELS), q("role", "Rolün", ROLES), q("goal", "Hedefin", GOALS),
      el("button", { class: "btn primary", "data-testid": "start", disabled: !ready, style: "margin-top:20px", on: { click: startGame } }, "Başla"),
      el("p", { class: "muted", style: "margin-top:20px;font-size:14px" }, "Bu bir eğitim oyunudur. Tüm veriler kurgusaldır, gerçek hasta verisi yoktur."));
  }

  function startGame() {
    state = E.newGame(profileDraft);
    tutorLog = []; hintLevel = 0; sessionId = null;
    render();
  }

  // ---------- Screen 2: sahne ----------
  function topBar() {
    return el("div", { class: "bar" },
      el("div", { class: "clock", "data-testid": "clock" }, E.clock(state.minutes)),
      el("div", { class: "progress", "data-testid": "progress" }, `Karar ${state.index + 1}/${DECISIONS.length}`));
  }

  /** Decide (once per screen) what the model says, reset the behaviour tracker, then draw the screen. */
  async function startDecision() {
    const token = ++renderToken;
    let result = { status: "none" };
    if (COLLECT) result = { status: "off" };
    else if (E.modelApplies(state)) {
      try {
        const p = await M.predict(E.features(state));
        result = { status: "ok", p, support: E.supportMode(p, await M.threshold()) };
      } catch (e) { result = { status: "error" }; }   // model missing or broken: v1 rules keep working (spec K8)
    }
    if (token !== renderToken) return;
    pred = result;
    track = { t0: performance.now(), sec: 0, last: null, ipucu: 0, tutor: 0 };
    viewDecision();
  }

  /** Model line shown to the player (transparent). */
  function modelLine() {
    if (pred.status === "ok") {
      return el("p", { class: "muted model", "data-testid": "model-line" }, "Uyum modeli: P(riskli) = ",
        el("span", { "data-cy": "p" }, pred.p.toFixed(4)),
        pred.support ? el("span", { class: "badge safe", "data-cy": "destek", style: "margin-left:8px" }, "Destek modu") : null);
    }
    const text = { none: "Uyum modeli: bu sahnede devrede değil (geçmiş davranış yok).", off: "Veri toplama modu: model kapalı.",
      error: "Uyum modeli yüklenemedi, standart kurallar kullanılıyor." }[pred.status];
    const cy = { none: "p-yok", off: "topla", error: "p-hata" }[pred.status];
    return el("p", { class: "muted model", "data-testid": "model-line", "data-cy": cy }, text);
  }

  function viewDecision() {
    const d = E.decision(state);
    const support = pred.status === "ok" && pred.support;
    const nodes = [topBar()];
    if (state.index === 0) {
      nodes.push(el("div", { class: "card", "data-testid": "story" },
        el("p", {}, START.text), el("p", { class: "muted" }, ROLES[state.profile.role].intro)));
    }
    nodes.push(el("h2", {}, d.title), el("p", { "data-testid": "prompt" }, d.prompt), modelLine());
    // support mode removes the time pressure; otherwise v1 rules (experienced players get the timer)
    if (E.hasTimer(state) && !support) nodes.push(timerNode());
    if (support || E.autoHint(state)) {
      const hints = support && E.autoHint(state) ? [d.hints[0], d.hints[1]] : [d.hints[0]];
      nodes.push(el("div", { class: "card hint", "data-testid": "auto-hint", "data-cy": support ? "destek-ipucu" : null },
        el("b", {}, "İpucu: "), hints.join(" ")));
    }
    for (const [id, o] of Object.entries(d.options)) {
      const touch = () => { if (track.last && track.last !== id) track.sec += 1; track.last = id; };
      nodes.push(el("button", { class: "opt", "data-testid": `choose-${id}`,
        on: { click: () => choose(id, false), pointerenter: touch, focus: touch } }, `${id}) ${o.label}`));
    }
    nodes.push(tutorBox(d));
    show(...nodes);
    if (E.hasTimer(state) && !support) startCountdown();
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
    // what the player did on this screen (data/SOZLUK.md); a timeout counts as 60 s
    const behavior = { sure: timedOut ? 60 : (performance.now() - track.t0) / 1000, sec: track.sec, ipucu: track.ipucu, tutor: track.tutor };
    state = E.choose(state, optionId, timedOut, behavior);
    tutorLog = []; hintLevel = 0;
    render();
  }

  // ---------- tutor box ----------
  function tutorBox(d) {
    const log = el("div", { class: "msgs", "data-testid": "tutor-log" },
      tutorLog.map((m) => el("div", { class: "msg " + m.who, "data-testid": "msg-" + m.who }, m.text)));
    const input = el("input", { type: "text", "data-testid": "tutor-input", placeholder: "Tutor'a sor…", "aria-label": "Tutor'a sor", maxlength: "300" });
    const ask = (text, isHint) => {
      if (isHint) track.ipucu += 1; else track.tutor += 1;   // the message text is never stored, only the count
      const r = T.respond({ decisionId: d.id, message: text, hintLevel });
      hintLevel = r.hintLevel;
      tutorLog.push({ who: "me", text }, { who: "bot", text: r.text });
      viewDecisionKeepTimer();
    };
    return el("div", { class: "card tutor", "data-testid": "tutor" },
      el("b", {}, "Tutor"), el("p", { class: "muted", style: "margin:4px 0" }, "Cevabı söylemez, soru sorar."), log,
      el("form", { class: "row", on: { submit: (e) => { e.preventDefault(); const v = input.value.trim(); if (v) ask(v, false); } } },
        input, el("button", { class: "btn small", type: "submit", "data-testid": "tutor-send" }, "Gönder"),
        el("button", { class: "btn small", type: "button", "data-testid": "tutor-hint", on: { click: () => ask("İpucu", true) } }, "İpucu")));
  }
  /** Re-render the decision screen but keep the running countdown value. */
  function viewDecisionKeepTimer() {
    const keep = secondsLeft;
    viewDecision();
    if (E.hasTimer(state) && !(pred.status === "ok" && pred.support)) { secondsLeft = keep; const s = document.querySelector("[data-testid=secs]"); if (s) s.textContent = String(keep); }
  }

  // ---------- outcome ----------
  function viewOutcome() {
    const d = E.decision(state);
    const c = state.choices[state.choices.length - 1];
    const o = d.options[c.option];
    const support = pred.status === "ok" && pred.support;
    show(topBar(), el("h2", {}, d.title),
      c.timedOut ? el("div", { class: "card danger", "data-testid": "timeout-note" }, "Süre doldu, B uygulandı.") : null,
      el("p", {}, `Seçimin: ${c.option}) ${o.label}`),
      el("div", { class: "card " + (c.safe ? "good" : "warn"), "data-testid": "what" }, el("b", {}, "Ne oldu: "), o.what),
      el("div", { class: "card", "data-testid": "why" }, el("b", {}, "Neden oldu: "), o.why),
      support ? el("div", { class: "card hint", "data-testid": "deep", "data-cy": "derin" }, el("b", {}, "Derin açıklama: "), o.deep) : null,
      el("button", { class: "btn primary", "data-testid": "next", on: { click: () => { state = E.advance(state); hintLevel = 0; tutorLog = []; render(); } } },
        state.index + 1 >= DECISIONS.length ? "Sonucu gör" : "Devam"));
  }

  // ---------- Screen 3: son ----------
  /** Random session id: 6 random bytes as hex. Not derived from anything about the player. */
  function randomId() {
    const b = new Uint8Array(6); crypto.getRandomValues(b);
    return "g" + Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  }

  function collectPanel() {
    sessionId = sessionId || randomId();
    const csv = [E.CSV_HEADER, ...E.sessionRows(state, sessionId)].map((r) => r.join(",")).join("\n") + "\n";
    const download = () => {
      const a = el("a", { href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })), download: `oturum-${sessionId}.csv` });
      document.body.append(a); a.click(); a.remove();
    };
    return el("div", { class: "card", "data-cy": "toplama-paneli" },
      el("b", {}, "Veri Toplama Modu: oturum verisi"),
      el("p", { class: "muted" }, "Dosya yalnızca aşağıdaki sayıları içerir. İndirmeden önce içeriğini görebilirsin; hiçbir yere kendiliğinden gönderilmez."),
      el("pre", { "data-cy": "csv-onizleme", style: "white-space:pre-wrap;font-size:12px;overflow-x:auto" }, csv),
      el("button", { class: "btn primary", "data-cy": "indir", on: { click: download } }, "Oturum verisini indir (CSV)"));
  }

  function viewEnding() {
    const e = E.ending(state);
    show(el("div", { class: "bar" }, el("div", { class: "clock" }, e.clock), el("div", { class: "progress" }, "Son")),
      el("div", { class: "ending-title " + (e.kind === "A" ? "good" : "bad"), "data-testid": "ending-title", "data-ending": e.kind }, e.title),
      el("div", { class: "card" }, e.decisions.map((x) => el("p", { "data-testid": "decision-summary" },
        el("b", {}, x.title + ": "), x.label + " ", el("span", { class: "badge " + (x.safe ? "safe" : "risky") }, x.safe ? "Güvenli" : "Riskli"),
        x.timedOut ? " (süre doldu)" : "", x.redo ? el("span", { class: "muted" }, " · Ne yapardın: " + x.redo) : null))),
      el("div", { class: "card", "data-testid": "goal-line" }, e.goalLine),
      COLLECT ? collectPanel() : null,
      el("button", { class: "btn primary", "data-testid": "replay", on: { click: () => { state = null; profileDraft = {}; viewIntro(); } } }, "Yeniden oyna"));
  }

  function render() {
    if (state.phase === "decision") startDecision();
    else if (state.phase === "outcome") viewOutcome();
    else viewEnding();
  }
  viewIntro();
})();
