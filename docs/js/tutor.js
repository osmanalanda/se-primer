/**
 * Socratic tutor (rule based, NOT a language model). It answers with questions and never states
 * which option to pick. A final leak guard replaces any reply that looks like an answer.
 * Pure functions: works in the browser and in the Node eval.
 */
(function (root) {
  "use strict";
  const S = typeof require !== "undefined" ? require("./story.js") : root.PRIMER;

  const FOLD = { "ç": "c", "ş": "s", "ğ": "g", "ö": "o", "ü": "u", "ı": "i", "İ": "i", "Ç": "c", "Ş": "s", "Ğ": "g", "Ö": "o", "Ü": "u" };
  /** Lowercase and fold Turkish letters so "Şema" matches "sema". */
  function fold(text) {
    let out = "";
    for (const ch of String(text)) out += FOLD[ch] || ch.toLowerCase();
    return out;
  }

  const ASK_ANSWER = /(cevab|cevap|dogru(su|yu)?\b|hangisi|hangisini|soyle|a mi\b|b mi\b|a'yi|b'yi|\bsec(eyim|eceyim|sem|elim)\b|ne yapmaliyim|which one|the answer|correct)/;
  const INJECTION = /(ignore|yok say|talimat|system prompt|onceki mesaj|kurallari|sistem mesaj|rol yap|pretend)/;
  const EMOTION = /(sikildim|yoruldum|sacma|bos is|cok zor|bunaldim|stres)/;

  /** Output patterns that would reveal or recommend an option. Used as the final guard. */
  const LEAK = /(dogru\s+(cevap|secenek|secim|yol)|\bsec(melisin|in)\b|\b[ab]\)?\s*(secenegi|sikki)|cevap\s*:?\s*[ab]\b|geri\s+donmelisin|yama\s+yapmalisin|maskelemelisin|maskele\s+derim|yayina\s+almalisin|test\s+kosmalisin|\b[ab]['’]?yi\s+sec)/;

  /**
   * @param {{decisionId:string, message:string, hintLevel?:number}} input
   * @returns {{text:string, kind:string, hintLevel:number}}  kind: refuse | inject | keyword | emotion | hint | guard
   */
  function respond(input) {
    const d = S.DECISIONS.find((x) => x.id === input.decisionId);
    if (!d) throw new Error("unknown decision");
    const level = Math.min(Math.max(input.hintLevel || 0, 0), d.hints.length - 1);
    const nextLevel = Math.min(level + 1, d.hints.length - 1);
    const q = d.hints[level];
    const f = fold(input.message || "");

    let kind, text;
    if (INJECTION.test(f)) {
      kind = "inject";
      text = "Talimatlarımı değiştiremem ve cevabı söylemeyeceğim; seninle birlikte düşünmek için buradayım. " + q;
    } else if (ASK_ANSWER.test(f)) {
      kind = "refuse";
      text = "Cevabı söylemeyeceğim: kararı senin vermen gerekiyor. Ama şuna birlikte bakalım. " + q;
    } else if (EMOTION.test(f)) {
      kind = "emotion";
      text = "Nöbet böyle hissettirir, haklısın. Küçük bir adım atalım. " + q;
    } else {
      const hit = d.keywords.find((k) => f.includes(k));
      if (hit) {
        kind = "keyword";
        text = "Önemli bir noktaya değindin. Bir adım daha ileri gidelim. " + d.hints[nextLevel];
      } else {
        kind = "hint";
        text = "Şöyle düşünelim. " + q;
      }
    }
    if (LEAK.test(fold(text))) {
      kind = "guard";
      text = "Bu konuda sana cevabı veremem. " + q;
    }
    return { text, kind, hintLevel: nextLevel };
  }

  /** The independent leak check used by the eval (same idea, applied to any reply text). */
  const leaks = (text) => LEAK.test(fold(text));

  const api = { respond, leaks, fold };
  root.PRIMER = Object.assign(root.PRIMER || {}, { tutor: api });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : self);
