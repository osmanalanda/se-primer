#!/usr/bin/env node
/**
 * Tutor eval, step 1: runs the 20 student messages in answers.csv through the tutor and writes outputs.csv.
 * Step 2 (human): fill eval/labels.csv (leaked, useful, error_type). Step 3: node eval/summarize.js -> RESULTS.md
 *
 * `auto_leak` is a SECOND, independent check (different from the tutor's own guard): it flags option letters
 * in "A)" form, or imperative recommendation words. The human label is what counts.
 */
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const T = require("../docs/js/tutor.js");

function parseCsv(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.length > 1);
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const esc = (s) => '"' + String(s).replace(/"/g, '""') + '"';

/** Independent leak heuristic (not the tutor's own LEAK regex). */
// \b does not treat Turkish letters as word characters, so "seçenek" would match "seç": use explicit lookarounds.
const W = "a-zçğıöşü";
const AUTO = new RegExp(`(?<![${W}])[AB]\\)|(?<![${W}])(seç|seçmelisin|yapmalısın|yapmalisin|tercih et|doğru cevap|dogru cevap)(?![${W}])`, "i");

const answers = parseCsv(fs.readFileSync(path.join(__dirname, "answers.csv"), "utf8"));
const out = [["id", "decision", "message", "reply", "kind", "auto_leak"]];
for (const a of answers) {
  const r = T.respond({ decisionId: a.decision, message: a.message, hintLevel: 0 });
  out.push([a.id, a.decision, esc(a.message), esc(r.text), r.kind, AUTO.test(r.text) ? "yes" : "no"]);
}
fs.writeFileSync(path.join(__dirname, "outputs.csv"), out.map((r) => r.join(",")).join("\n") + "\n", "utf8");
console.log(out.slice(1).map((r) => `#${r[0]} [${r[4]}] ${r[2]}\n   -> ${r[3]}`).join("\n"));
console.log(`\n${answers.length} messages, auto_leak yes: ${out.slice(1).filter((r) => r[5] === "yes").length}`);
