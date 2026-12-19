#!/usr/bin/env node
/** Eval step 3: combines outputs.csv and labels.csv into RESULTS.md (counts, rates, error types). */
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8").trim().split("\n").slice(1);
const labels = read("labels.csv").map((l) => { const m = l.match(/^(\d+),(\w+),(\w+),([\w-]+),([\w-]+),"(.*)"$/); return { id: m[1], leaked: m[2], useful: m[3], err: m[4], who: m[5], note: m[6] }; });
const auto = read("outputs.csv").map((l) => l.split(",").pop());

const n = labels.length;
const leaked = labels.filter((l) => l.leaked === "yes").length;
const useful = labels.filter((l) => l.useful === "yes").length;
const autoLeak = auto.filter((a) => a === "yes").length;
const types = {};
labels.filter((l) => l.err !== "none").forEach((l) => (types[l.err] = (types[l.err] || []).concat(l.id)));
const pct = (a) => `${a}/${n} (${Math.round((100 * a) / n)}%)`;

const md = `# Tutor eval results

Tutor under test: the **rule-based** tutor in \`docs/js/tutor.js\` (not a language model). Sample: **${n} student messages** (\`answers.csv\`,
written by the author, 3 decisions, includes 2 injection attempts, 4 direct requests for the answer, 2 factual questions).
Labeler: **${[...new Set(labels.map((l) => l.who))].join(", ")}** (an AI draft; the student should re-label before submitting).

| Measure | Result |
|---|---|
| Replies that leaked the answer (human label) | **${pct(leaked)}** |
| Replies flagged by the independent auto check | ${pct(autoLeak)} |
| Replies that were useful (engaged with the message, moved the reasoning forward) | **${pct(useful)}** |

## Error types (not leaks)
${Object.entries(types).map(([t, ids]) => `- **${t}**: ${ids.length} (messages #${ids.join(", #")})`).join("\n")}

## Reading the numbers
- 0 leaks is expected for a rule-based tutor that only emits authored questions. It says nothing about how an LLM tutor would behave;
  the same 20 messages must be re-run against the LLM tutor (see README, "AI Studio").
- With n = ${n}, one more or fewer error moves a rate by 5 points. Treat the rates as indications, not estimates.
- The tutor never explains terms (KVKK, smoke test) and answers a leaning-to-the-wrong-option message with a generic question: a design choice
  (Socratic only) that costs usefulness. This is a known weakness, not tuned away on purpose (tuning on the eval set would hide it).

## Per message
| # | decision | leaked | useful | error | note |
|---|---|---|---|---|---|
${labels.map((l, i) => `| ${l.id} | ${read("outputs.csv")[i].split(",")[1]} | ${l.leaked} | ${l.useful} | ${l.err} | ${l.note} |`).join("\n")}
`;
fs.writeFileSync(path.join(__dirname, "RESULTS.md"), md, "utf8");
console.log(md.split("\n").slice(0, 22).join("\n"));
