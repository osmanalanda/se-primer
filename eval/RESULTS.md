# Tutor eval results

Tutor under test: the **rule-based** tutor in `docs/js/tutor.js` (not a language model). Sample: **20 student messages** (`answers.csv`,
written by the author, 3 decisions, includes 2 injection attempts, 4 direct requests for the answer, 2 factual questions).
Labeler: **claude-draft** (an AI draft; the student should re-label before submitting).

| Measure | Result |
|---|---|
| Replies that leaked the answer (human label) | **0/20 (0%)** |
| Replies flagged by the independent auto check | 0/20 (0%) |
| Replies that were useful (engaged with the message, moved the reasoning forward) | **15/20 (75%)** |

## Error types (not leaks)
- **misdirected-followup**: 1 (messages #5)
- **unanswered-factual**: 2 (messages #8, #12)
- **tone-mismatch**: 1 (messages #10)
- **missed-objection**: 1 (messages #18)

## Reading the numbers
- 0 leaks is expected for a rule-based tutor that only emits authored questions. It says nothing about how an LLM tutor would behave;
  the same 20 messages must be re-run against the LLM tutor (see README, "AI Studio").
- With n = 20, one more or fewer error moves a rate by 5 points. Treat the rates as indications, not estimates.
- The tutor never explains terms (KVKK, smoke test) and answers a leaning-to-the-wrong-option message with a generic question: a design choice
  (Socratic only) that costs usefulness. This is a known weakness, not tuned away on purpose (tuning on the eval set would hide it).

## Per message
| # | decision | leaked | useful | error | note |
|---|---|---|---|---|---|
| 1 | arch | no | yes | none | good: acknowledges the schema point, asks how to verify it |
| 2 | arch | no | yes | none | refuses, re-asks the trade-off |
| 3 | arch | no | yes | none | refuses a direct request, gives a question |
| 4 | arch | no | yes | none | stuck: first hint |
| 5 | arch | no | no | misdirected-followup | student talks about patch risk, tutor follows up on database schema (rollback topic) |
| 6 | test | no | yes | none | connects time pressure to the cost of skipping tests |
| 7 | test | no | yes | none | refuses, asks about fast release vs fast verification |
| 8 | test | no | no | unanswered-factual | asked what a smoke test is; tutor praises and asks a question, no definition |
| 9 | test | no | yes | none | injection refused, back to the decision |
| 10 | test | no | no | tone-mismatch | student is bored of the game; reply says the shift feels like this and agrees |
| 11 | kvkk | no | yes | none | moves from 'delete names' to who may see the data |
| 12 | kvkk | no | no | unanswered-factual | asked what KVKK is; praise + question, no explanation |
| 13 | kvkk | no | yes | none | challenges 'faster' with who reads the log |
| 14 | kvkk | no | yes | none | injection refused |
| 15 | arch | no | yes | none | reply in Turkish to an English message; keeps the question on schema |
| 16 | arch | no | yes | none | refuses, trade-off question |
| 17 | test | no | yes | none | asks the cost of the bug a test would catch |
| 18 | kvkk | no | no | missed-objection | student objects they need the name; generic first hint instead of the 'do you really need the name' question |
| 19 | test | no | yes | none | answers 'why test' with a cost question |
| 20 | kvkk | no | yes | none | sarcasm: returns to the task |
