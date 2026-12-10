---
title: "Software Engineering - Assignment #06"
subtitle: "Code-based vs low-code, agentic code review and security: KBTU Grade Calculator"
author: "Fedorov Timur, Practice group Tue 09-12"
date: "AI assistant: Claude (Anthropic), model Claude Opus 5.5, 10 December 2026"
---

# 0. Summary

| Item | Result |
|---|---|
| Application | KBTU Grade Calculator: total, letter and GPA, or the minimum final score needed for a target letter |
| Code-based version | HTML + JavaScript modules, Vitest + jsdom; **43 / 43 tests pass** |
| Low-code version | Appsmith (free cloud plan): 3 inputs, 1 select, 1 button, 1 text, one JS object; built and tested by me |
| Common test suite | 13 identical cases, written before the comparison: code **13 / 13**, low-code **13 / 13** run (12 exactly as written, 1 with a small input difference) |
| Agentic code review | 7 findings: 5 confirmed by failing tests, 1 confirmed by inspection, 1 confirmed hardening; **6 fixed** |
| Security | SAST (semgrep), SCA (npm audit: 3 to 0 vulnerabilities), DAST (18 payloads, JS-off check): no open high risk |
| Decision | **Ready with conditions** (code-based version selected) |

**How AI was used.** Claude Opus 5.5 in claude.ai was my coding assistant. For the review I used a **separate Claude session
that could only read the code**. Its exact prompt and full answer are in `docs/ai/` and in **AI_Evidence_A06_Fedorov_Timur.pdf**.

# 1. Task #01: Baseline and requirements

## 1.1 User, problem, feature, scope

**User:** a KBTU student during the exam session. **Problem:** after two attestations, students want to know two things fast:
"am I allowed to take the final?" and "how many points do I need on the final for a B?". People count this by hand or in
a chat and often forget the special rules, for example that a final below 19.5 of 40 is FX even when the total is high.
**Feature:** one form with four inputs: attestation 1, attestation 2, final exam (optional) and target letter. If the final is
filled in, the app shows the total, the letter and the GPA points. If it is empty, the app shows the minimum final score for the
target letter, or says that the letter is no longer possible and shows the best letter that is still possible. It also says when
a student is not admitted, and the difference between F (retake in the summer term) and FX (final exam re-sit). **Scope:** one page, KBTU rules only, fictional numbers in all tests, no login,
no database, nothing is stored or sent, no LLM. **Out of scope:** GPA for a whole semester, retakes, the FX grade.
*(about 190 words)*

**Rules** (KBTU documents, corrected by me during the work): attestations up to 30 each, final up to 40; admission needs at least
29.5 of 60 in attestations, otherwise F; a final below 9.5 of 40 is **F (retake in the summer term)**; a final from 9.5 to below
19.5 is **FX (final exam re-sit)**; letters A 95, A- 90, B+ 85, B 80, B- 75, C+ 70, C 65, C- 60, D+ 55, D 50, F below 50;
GPA points 4.0 to 1.0 (Kazakhstan scale).

**Requirement change during the work.** The first version used 30 / 20 limits from an older KBTU document. I corrected them to
29.5 / 19.5 / 9.5 and added FX and the "retake (summer term)" wording. The code, the common suite and the Appsmith JS object were
updated together before the Appsmith run (commits "Requirement change from owner", "Owner clarification", "Wording").

## 1.2 Acceptance criteria

| ID | Criterion |
|---|---|
| AC1 | With all three scores, the app shows total / 100, the letter and GPA points; no rounding up (89.9 is B+) |
| AC2 | If attestations are below 29.5 of 60, the app says "F, retake: not admitted", whatever the final is |
| AC3 | A final below 9.5 of 40 gives F (retake, summer term); from 9.5 to below 19.5 gives FX (final exam re-sit); the total is shown |
| AC4 | With an empty final, the app shows the minimum final (never below 19.5) for the target letter, or "not possible" with the best letter |
| AC5 | Invalid input (empty, not a number, out of range, negative) is rejected with a clear message per field; nothing is calculated |
| AC6 | Failure handling: an internal error never leaves an old result on screen; without JavaScript the form cannot be sent |

## 1.3 Inputs, outputs, example

| Input | Format | Output |
|---|---|---|
| Attestation 1, 2 | text, 0-30, at most one decimal, comma or dot | one line of text: result, "need", "not possible", "not admitted", or errors per field |
| Final exam | text, 0-40, optional | |
| Target letter | A ... D | |

Example: 25, 25, 35 gives "Total 85 / 100: B+ (GPA 3.33)."; 25, 25, empty, target B gives "You need at least 30 / 40 on the final for B."

## 1.4 Starting point and environment

New application, so the starting version is an empty project (Git tag `code-v1` is the first working code version).
Tools: Node.js 22.23.5, Vitest 5.1.2 (started with 3.2.7), jsdom 26.1.0, Chromium (Playwright) for screenshots, semgrep 1.99.0;
Appsmith cloud (app.appsmith.com), free plan, used in my browser on Windows.

# 2. Task #02: Code-based implementation

| File | Job |
|---|---|
| `src/rules.js` | the KBTU rules as data (single source) |
| `src/validate.js` | **input validation** only: text to numbers or field errors |
| `src/grade.js` | **core logic** only: pure functions, result objects with a status |
| `src/messages.js` | **user-facing output** only: status and error codes to text |
| `src/app.js`, `src/main.js`, `index.html`, `style.css` | page: reads the form, shows text with `textContent` |

Run: `python3 -m http.server 8000` and open `http://localhost:8000`. Test: `npm install`, then `npm test`.

**AI prompts and my own decisions.** Claude wrote the modules from my rules. My decisions: accept a comma as the decimal sign
(people in Kazakhstan type "25,5"); no rounding up of totals; the minimum need is never below 19.5 (the FX limit); keep the target
letter even when the final is filled (it is ignored then). Screenshots: `evidence/screenshots/code-*.png`.

![TC01 result](evidence/screenshots/code-TC01.png){width=49%} ![TC11 invalid input](evidence/screenshots/code-TC11.png){width=49%}

![TC05 FX](evidence/screenshots/code-TC05.png){width=49%} ![TC13 on a phone](evidence/screenshots/code-TC13-mobile.png){width=30%}

# 3. Task #03: Low-code implementation (Appsmith)

Built in Appsmith cloud (free plan, no subscription) by following `appsmith/INSTRUCTIONS_RU.md`. Export:
`appsmith/export/KBTU_Grade_Calculator_appsmith_export.json`. I checked the export with a script: the JS object `Grade` is
**identical** to `appsmith/Grade_JSObject.js`, the app has 0 data sources and is not public.

| Part | How it was configured |
|---|---|
| Inputs | 3 Input widgets `inp_att1`, `inp_att2`, `inp_final`, data type Text |
| Rules | one JS object `Grade` (the same rules as the code version; this is the "expression / small script" part allowed by the task) |
| Target letter | Select widget `sel_target`, options as JSON, default B |
| Output | Button `Calculate` with onClick `{{Grade.run();}}`, Text widget `txt_result` with `{{appsmith.store.result}}` |
| Sample data | typed in Preview mode, the same 13 cases |

**Platform restrictions and workarounds (observed)**

1. Validation and the rules cannot be built only with clicks; I needed a JS object, so "low-code" here means code inside the builder.
2. The Number input type would block "abc" by itself, so the invalid-input test would not test my rules; I used Text inputs.
3. The JS object created first got the wrong name (`sel_target`), and the button and the select options were hard to find; this cost
   debugging time (see section 7).
4. The Select kept its default label "Source Data" instead of "Target grade" (visible in the screenshots): a small usability defect.
5. Results go through `storeValue`, which by default keeps them in the browser between sessions.
6. Nothing in the low-code version is mocked or simulated: every result below comes from a real click in Appsmith Preview.

![Appsmith editor: widgets and button settings](evidence/appsmith/appsmith-editor-ui-button.png){width=100%}

![Appsmith editor: JS object Grade](evidence/appsmith/appsmith-editor-js-object.png){width=100%}

![Appsmith TC05 (FX)](evidence/appsmith/appsmith-TC05.png){width=49%} ![Appsmith TC11 (invalid input)](evidence/appsmith/appsmith-TC11.png){width=49%}

# 4. Task #04: Common test suite

The 13 cases were written in `tests/cases.json` **before** the comparison (updated once, before the Appsmith run, when the rules changed). The code version runs them twice: on the functions
(`tests/core.test.js`) and typed into the real page (`tests/ui.test.js`). The low-code results come only from real runs in
Appsmith; a simulated answer is never counted as a pass.

| ID | Type | Input (att1 / att2 / final / target) | Expected | Code observed | Low-code observed (screenshot) | Pass / Fail |
|---|---|---|---|---|---|---|
| TC01 | normal | 25 / 25 / 35 / B | Total 85 / 100: B+ (GPA 3.33). | same text | same text (`appsmith-TC01.png`) | code Pass, low-code Pass |
| TC02 | boundary | 15 / 14.5 / 40 / B | Total 69.5 / 100: C (GPA 2.00). | same text | same text (`appsmith-TC02.png`) | code Pass, low-code Pass |
| TC03 | boundary | 15 / 14.4 / 40 / B | F, retake (summer term): not admitted to the final, attestations 29.4 / 60, at least 29.5 needed. | same text | same text (`appsmith-TC03.png`) | code Pass, low-code Pass |
| TC04 | boundary | 30 / 30 / 19.5 / B | Total 79.5 / 100: B- (GPA 2.67). | same text | same text (`appsmith-TC04.png`) | code Pass, low-code Pass |
| TC05 | boundary | 30 / 30 / 19.4 / B | FX, final exam re-sit: the final is below 19.5 / 40 (total 79.4). | same text | same text (`appsmith-TC05.png`) | code Pass, low-code Pass |
| TC06 | boundary | 30 / 30 / 9.4 / B | F, retake (summer term): the final is below 9.5 / 40 (total 69.4). | same text | same text (`appsmith-TC06.png`) | code Pass, low-code Pass |
| TC07 | boundary | 30 / 24.9 / 40 / B | Total 94.9 / 100: A- (GPA 3.67). | same text | same text (`appsmith-TC07.png`) | code Pass, low-code Pass |
| TC08 | need mode | 25 / 25 / (empty) / B | You need at least 30 / 40 on the final for B. | same text | same text (`appsmith-TC08.png`) | code Pass, low-code Pass |
| TC09 | need mode | 25 / 25 / (empty) / A | A is not possible any more. Best possible with 40 / 40: A-. | same text | same text (`appsmith-TC09.png`) | code Pass, low-code Pass |
| TC10 | need mode | 30 / 30 / (empty) / D | You need at least 19.5 / 40 on the final for D. | same text | same text (`appsmith-TC10.png`) | code Pass, low-code Pass |
| TC11 | invalid input | 31 / abc / (empty) / B | ERRORS: Attestation 1 must be from 0 to 30. \| Attestation 2 must be a number like 25 or 25.5. | same text | same text (target D was selected instead of B; errors come first, so it does not change the result) (`appsmith-TC11.png`) | code Pass, low-code Pass |
| TC12 | invalid input | (empty) / 20 / 41 / B | ERRORS: Attestation 1 is required. \| Final exam must be from 0 to 40. | same text | same text (`appsmith-TC12.png`) | code Pass, low-code Pass |
| TC13 | decimals | 25,1 / 25.2 / 30 / B | Total 80.3 / 100: B (GPA 3.00). | same text | same text, but typed "25.1" instead of "25,1": the comma path was **not** run in Appsmith (`appsmith-TC13.png`) | code Pass, low-code Pass (dot variant only) |
| R1 | repeated operations | click twice, then change one value | same text, then updated text | Pass (`ui.test.js`) | not executed in Appsmith | code Pass, low-code not run |

**Totals:** code 13 / 13 (both suites) + repeated-use check; low-code 13 / 13 run and matched (TC13 only with a dot), repeated-use check not run.

Extra code-only tests: 3 unit checks, 2 UI checks (repeated use, HTML input) and 12 review tests in `tests/review.test.js`;
full run `evidence/final-tests.txt`: **43 / 43**. Mutation check (`evidence/mutation-check.txt`): 7 / 7 planted bugs caught,
including the 2 that the AI reviewer showed were not caught before.

# 5. Task #05: Agentic code review

Prompt: `docs/ai/prompt-01-code-review.txt` (read-only, no automatic changes). For each finding I first wrote a test
(`tests/review.test.js`); 5 tests **failed** before the fixes (`evidence/review-tests-before-fix.txt`).

| ID | Category | Finding | My check | Class | Fixed? |
|---|---|---|---|---|---|
| F1 | failure handling | if the calculation throws, the old grade stays on screen | test failed | confirmed | **yes**: try/catch, error text |
| F2 | testing | need = exactly 40 and decimal need were not tested; 2 bugs survived | mutation re-run | confirmed | **yes**: 4 tests; mutants now caught |
| F3 | input handling | empty target silently became "D" | test failed | confirmed | **yes**: "Target grade is required." |
| F4 | input handling | "-1" gave "must be a number" instead of a range error | test failed | confirmed | **yes**: range error (message for "25.55" kept, so the common suite did not change) |
| F5 | privacy | without JavaScript the form sends grades in the URL | test failed; DAST with JS off | confirmed | **yes**: button disabled until the script runs, `<noscript>`, `form-action 'none'` |
| F6 | maintainability | rule numbers repeated in messages and the footer | inspection | confirmed | **yes**: built from `rules.js` |
| F7 | security hardening | CSP missing `base-uri`, `form-action`, `object-src`; inline CSS needed `'unsafe-inline'` | test failed | confirmed (not a vulnerability) | **yes**: CSS moved to `style.css`, CSP tightened |
| note | | "GPA points not verified" | KBTU documents give only the 100-point scale | plausible | kept, marked "check your syllabus" |

No finding was unsupported. The reviewer was careful: it marked its guesses (F5 with `file://`) and its unverified points itself.

# 6. Task #06: Security assessment

## 6.1 Threat model

| Part | Content |
|---|---|
| Assets | the student's grades typed into the form (personal, but not secret); the correctness of the answer |
| Trust boundaries | user input into the page; the page and the browser; for Appsmith: browser to Appsmith cloud |
| Attack surface | 3 text fields, 1 select, the URL; for Appsmith: the app's share link and workspace permissions |
| Likely misuse | script injection (XSS) through fields or a changed `<select>`; very long input; grades leaking into URLs or logs; a public link showing someone's data; a malicious package in the test tools |

## 6.2 Checks

| Check | Code-based | Low-code (Appsmith) |
|---|---|---|
| Input validation | strict pattern, range per field, whitelist for the letter | same JS object logic (export checked: identical code); inputs set to plain text so the check is ours, not the widget's |
| Output handling / XSS | only `textContent`; SAST: 0 HTML sinks | Text widget shows the result as text; TC11 ("abc") showed the error text, not HTML; the platform renders widgets, so I cannot run SAST on its code |
| Permissions and sharing | static files, no accounts | app is private (`isPublic: false` in the export), visible only in my workspace; it was not deployed; sharing needs an Appsmith account |
| Secrets | none needed | none needed (no API keys) |
| Data storage | nothing stored or sent | **`storeValue` keeps the result text in the browser's local storage by default (Appsmith docs), so the last grade stays after reload**; inputs are processed in the Appsmith runtime in the browser |

## 6.3 SAST, DAST, SCA

- **SAST (source inspection):** semgrep 1.99.0 with my own rules `security/semgrep-rules.yml` (the online rule registry is
  blocked in my test environment): HTML sinks, `eval`, network and storage calls. Result: **0 findings** in `src/` and
  `index.html`. Self-check: the same rules do find the `innerHTML` line in my old A04 code (`evidence/security-sast-sca.txt`).
- **DAST (safe runtime checks, only on my own local page):** 6 payloads in each of the 3 fields (script tags, `onerror`,
  `javascript:`, `1e9`, `0x1F`, 500 digits) and a changed `<select>` value. Result: no alert, no injected elements, every
  payload rejected; `maxlength` cuts long input; with JavaScript off the button stays disabled and the URL does not change
  (`evidence/security-dast.txt`).
- **SCA (dependency review):** the page has **0 runtime dependencies**. `npm audit` found **3 vulnerabilities in the test
  tools** (Vitest 3.2.7: 1 moderate in `@vitest/mocker`, 2 critical in `tinypool`). Fixed by upgrading to Vitest 5.1.2:
  **0 vulnerabilities**, all tests still passed (39 / 39 at that time, 43 / 43 now). For Appsmith, platform and widget updates are done by the vendor: I cannot
  review or pin them.

## 6.4 AI agent tools and prompt injection

The review agent could read files and run tests, but it was told not to edit, and it did not (it checked `git status`). It
had no secrets, no network keys and no deploy rights. The app has no LLM feature, so user input never reaches a model. A
prompt-injection risk exists only in my workflow: if review text or code comments contained instructions, an agent with write
rights could follow them. Control: read-only review agents, and I apply every change myself after a failing test.

# 7. Task #07: Comparison

## 7.1 Time

| Phase | Code-based (AI-assisted, wall clock from my logs) | Low-code (my own clicks) |
|---|---|---|
| Setup | 13 s (project, Vitest) | about 4 min (account, new app) |
| Implementation | about 1.5 min (AI wrote 5 modules + page) | about 9 min (6 widgets, JS object, bindings) |
| Debugging | 1 fix (test file path), inside the time above | about 6 min (wrong JS object name, finding the Select options and the button) |
| Testing | automated: about 2 s per run; review, security and fixes about 6 min; rule changes about 5 min | about 7 min (13 cases by hand + screenshots) |

How measured: code phases from timestamps written by my scripts (`23:00:10` setup, `23:00:23` start, `23:01:46` tests pass,
`23:08:04` review fixes done). Low-code phases are **estimates** from the times of my chat messages (first question 23:19, last
problem 23:25) and the screenshot file names (first test 23:34, last 23:38, editor 23:40-23:41); I did not use a stopwatch.
The times are not a fair race: on the code side an AI wrote the code, on the low-code side I clicked myself.

## 7.2 Matrix

| Criterion | Code-based | Low-code (Appsmith) | Evidence |
|---|---|---|---|
| Common tests passed | 13 / 13 | 13 / 13 run (1 with a dot instead of a comma) | section 4 |
| Automated tests | 43, run in 2 s, any time | none; every case typed by hand | `evidence/final-tests.txt` |
| Regression safety | mutation check 7 / 7 | no way to run tests automatically on the free plan | `evidence/mutation-check.txt` |
| Customization | full (layout, CSP, messages, accessibility) | good for forms; rules still need JavaScript | screenshots |
| Maintainability | 6 small modules, one rules file | one JS object inside the platform, edited in the browser | export file |
| Security controls | CSP, no storage, no sinks, SAST/DAST/SCA run | platform-managed; app private; result stored in local storage by default | section 6 |
| Versioning / portability | Git history, static files run anywhere | JSON export, imports only into Appsmith; Git needs connecting | `appsmith/export/` |
| Cost | free (static hosting) | free plan used; paid plans for some team features | |
| Hosting | needs any static host | hosted by Appsmith, needs an account to view | |

## 7.3 Which approach for this feature

**Code-based.** The feature is pure rules with many boundaries (29.5, 9.5, 19.5, 94.9), so automatic tests and the mutation
check matter more than fast UI building. The code version also stores nothing and runs anywhere without an account.
Low-code would be my choice for an internal tool with tables and a database, where its widgets save more work.

# 8. Task #08: Final engineering decision

## 8.1 Defects, fixes, limits

- **Confirmed and fixed:** F1 (old result after an error), F2 (two untested boundaries), F3 (silent "D"), F4 (wrong message for
  negatives), F5 (grades in the URL without JavaScript), F6 (repeated rule numbers), F7 (weak CSP); SCA: 3 vulnerable test
  packages, fixed by Vitest 5.1.2.
- **Remaining limitations:** the GPA points and the scale should be checked against the course syllabus; the FX grade is shown as a
  message, not as part of GPA; the low-code version keeps the last result in local storage and its select label is "Source Data";
  the comma input and repeated use were not tested in Appsmith.
- **Residual security risks:** low. No secrets, no server, no storage in the code version. For Appsmith the platform code and
  updates are outside my control (SCA not possible).

## 8.2 Release decision: Ready with conditions

The code-based version is ready to use: 43 / 43 tests, 7 / 7 mutants caught, SAST 0 findings, DAST 0 problems, SCA 0
vulnerabilities. Conditions: (1) I confirm the scale and GPA points with the syllabus; (2) the Appsmith version is used only
after changing `storeValue("result", text)` to `storeValue("result", text, false)` and fixing the select label.

## 8.3 Reflection

The AI assistant was useful in two ways. It wrote the first working version very fast, with validation, logic and output in
separate files. The separate review session was even more useful: it found five real problems, and two of them were bugs that all
my tests had missed. It proved this by changing the code and running the tests. I did not trust any finding without checking it. I
wrote a test first, saw it fail, and then fixed the code.

Some AI content was wrong or out of date. The first rules came from an old KBTU document with 30 and 20 points, and I had to
correct them to 29.5, 19.5 and 9.5 and add FX. The Appsmith code from the AI used `storeValue` without saying that the
platform keeps the result in the browser by default. This was found later in the Appsmith docs.

Next I would fix the Appsmith storage and add an accessibility check with a screen reader. *(about 170 words)*

# Appendix A: AI use record

| # | Tool, date | Prompt (summary) | Output used | Problems | Decision | Verification |
|---|---|---|---|---|---|---|
| 1 | Claude Opus 5.5, separate read-only session, 10 Dec 2026 | Review correctness, security, maintainability, tests, failure handling; 5-8 findings with evidence | F1-F7 | none wrong; guesses were marked | 6 fixed, 1 note kept | 5 tests failed first, now pass; mutation check |
| main | Claude Opus 5.5 in claude.ai | write the modules, tests, Appsmith JS object and instructions, security checks | code, tests, `appsmith/` | jsdom file path error in tests; npm audit found old Vitest | fixed path; upgraded Vitest | 43 / 43; audit 0 |

Full prompt and answer: `docs/ai/` and **AI_Evidence_A06_Fedorov_Timur.pdf**.
