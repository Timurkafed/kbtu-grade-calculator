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
| Code-based version | HTML + JavaScript modules, Vitest + jsdom; **39 / 39 tests pass** |
| Low-code version | Appsmith (free cloud plan): {{APPSMITH_SUMMARY}} |
| Common test suite | 12 identical cases, written before the comparison: code {{CODE_PASS}} / 12, low-code {{LC_PASS}} / 12 |
| Agentic code review | 7 findings: 5 confirmed by failing tests, 1 confirmed by inspection, 1 confirmed hardening; **6 fixed** |
| Security | SAST (semgrep), SCA (npm audit: 3 to 0 vulnerabilities), DAST (18 payloads, JS-off check): no open high risk |
| Decision | **{{DECISION}}** |

**How AI was used.** Claude Opus 5.5 in claude.ai was my coding assistant. For the review I used a **separate Claude session
that could only read the code**. Its exact prompt and full answer are in `docs/ai/` and in **AI_Evidence_A06_Fedorov_Timur.pdf**.

# 1. Task #01: Baseline and requirements

## 1.1 User, problem, feature, scope

**User:** a KBTU student during the exam session. **Problem:** after two attestations, students want to know two things fast:
"am I allowed to take the final?" and "how many points do I need on the final for a B?". People count this by hand or in
a chat and often forget the special rules, for example that a final below 20 of 40 is an F even when the total is high.
**Feature:** one form with four inputs: attestation 1, attestation 2, final exam (optional) and target letter. If the final is
filled in, the app shows the total, the letter and the GPA points. If it is empty, the app shows the minimum final score for the
target letter, or says that the letter is no longer possible and shows the best letter that is still possible. It also says when
a student is not admitted to the final. **Scope:** one page, KBTU rules only, fictional numbers in all tests, no login,
no database, nothing is stored or sent, no LLM. **Out of scope:** GPA for a whole semester, retakes, the FX grade.
*(about 190 words)*

**Rules** (from KBTU documents; the course syllabus can differ): attestations up to 30 each, final up to 40; admission needs
at least 30 of 60 in attestations; a final below 20 of 40 is F; letters A 95, A- 90, B+ 85, B 80, B- 75, C+ 70, C 65, C- 60,
D+ 55, D 50, F below 50; GPA points 4.0 to 1.0 (Kazakhstan scale).

## 1.2 Acceptance criteria

| ID | Criterion |
|---|---|
| AC1 | With all three scores, the app shows total / 100, the letter and GPA points; no rounding up (89.9 is B+) |
| AC2 | If attestations are below 30 of 60, the app says "not admitted", whatever the final is |
| AC3 | A final below 20 of 40 gives F with the total shown |
| AC4 | With an empty final, the app shows the minimum final (never below 20) for the target letter, or "not possible" with the best letter |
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
Appsmith cloud, free plan, {{APPSMITH_BROWSER}}.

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
(people in Kazakhstan type "25,5"); no rounding up of totals; the minimum need is never below 20 (the final rule); keep the target
letter even when the final is filled (it is ignored then). Screenshots: `evidence/screenshots/code-*.png`.

![TC01 result](evidence/screenshots/code-TC01.png){width=49%} ![TC10 invalid input](evidence/screenshots/code-TC10.png){width=49%}

![TC08 not possible](evidence/screenshots/code-TC08.png){width=49%} ![TC12 on a phone](evidence/screenshots/code-TC12-mobile.png){width=30%}

# 3. Task #03: Low-code implementation (Appsmith)

{{APPSMITH_SECTION}}

# 4. Task #04: Common test suite

The 12 cases were written in `tests/cases.json` **before** the comparison. The code version runs them twice: on the functions
(`tests/core.test.js`) and typed into the real page (`tests/ui.test.js`). The low-code results come only from real runs in
Appsmith; a simulated answer is never counted as a pass.

{{TEST_TABLE}}

Extra code-only tests (after the review): 10 more in `tests/review.test.js`; full run `evidence/final-tests.txt`: **39 / 39**.
Mutation check (`evidence/mutation-check.txt`): 6 / 6 planted bugs caught, including the 2 that the AI reviewer showed were not
caught before.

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
| Input validation | strict pattern, range per field, whitelist for the letter | same JS object logic; {{LC_VALIDATION}} |
| Output handling / XSS | only `textContent`; SAST: 0 HTML sinks | Text widget shows text; {{LC_XSS}} |
| Permissions and sharing | static files, no accounts | {{LC_SHARING}} |
| Secrets | none needed | none needed (no API keys) |
| Data storage | nothing stored or sent | {{LC_STORAGE}} |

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
  **0 vulnerabilities**, 39 / 39 tests still pass. For Appsmith, platform and widget updates are done by the vendor: I cannot
  review or pin them.

## 6.4 AI agent tools and prompt injection

The review agent could read files and run tests, but it was told not to edit, and it did not (it checked `git status`). It
had no secrets, no network keys and no deploy rights. The app has no LLM feature, so user input never reaches a model. A
prompt-injection risk exists only in my workflow: if review text or code comments contained instructions, an agent with write
rights could follow them. Control: read-only review agents, and I apply every change myself after a failing test.

# 7. Task #07: Comparison

{{COMPARISON}}

# 8. Task #08: Final engineering decision

{{DECISION_SECTION}}

# Appendix A: AI use record

| # | Tool, date | Prompt (summary) | Output used | Problems | Decision | Verification |
|---|---|---|---|---|---|---|
| 1 | Claude Opus 5.5, separate read-only session, 10 Dec 2026 | Review correctness, security, maintainability, tests, failure handling; 5-8 findings with evidence | F1-F7 | none wrong; guesses were marked | 6 fixed, 1 note kept | 5 tests failed first, now pass; mutation check |
| main | Claude Opus 5.5 in claude.ai | write the modules, tests, Appsmith JS object and instructions, security checks | code, tests, `appsmith/` | jsdom file path error in tests; npm audit found old Vitest | fixed path; upgraded Vitest | 39 / 39; audit 0 |

Full prompt and answer: `docs/ai/` and **AI_Evidence_A06_Fedorov_Timur.pdf**.
