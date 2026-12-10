# AI answer 01: read-only code review (complete, unedited text below this line)

# Code review: KBTU grade calculator (/home/claude/a06)

**What I did:** I read every file in your list. I ran `npx vitest run`, and all **29/29 tests pass** (12 common cases × 2 suites + 5 extra). I also ran some test scripts in `/tmp`. These did not change your code:
- direct calls to `validate()` and `calculate()` with edge-case inputs;
- a jsdom test that makes `calculate` throw on purpose;
- three "mutation" tests: I changed one line in a copy of `src/` and checked if your tests notice.

**Summary:** The grading rules work correctly for all 12 cases and for my extra probes (admission boundary, final < 20, need mode with the 20-point minimum, the "impossible" case, comma decimals). The layers are cleanly separated. I found **no XSS**: all output uses `textContent`, there is no `innerHTML`/`eval`, and the target letter is checked against a whitelist. The problems are mainly in **failure handling, test gaps and input edge cases**.

---

### F1 – Failure handling – **Medium** – Old result stays on screen when an error happens
- **Evidence:** `src/app.js:24-38`. `runForm` has no `try/catch`. It clears the field errors (line 25) but not the result box. Then it calls `calculate()` (line 36). `src/grade.js:26` throws a `TypeError` if the target is not in `SCALE`, and `grade.js:29` throws if `letterFor` returns `undefined`. Also, `KIND[r.status]` (line 37) gives the class `result undefined` for an unknown status.
- **Why it matters:** If something goes wrong (for example, a broken edit to `rules.js` later), the user still sees the **previous** grade. That grade belongs to different numbers, so it is wrong information, and there is no error message.
- **Reproduce (tested):** In a jsdom probe I mocked `calculate` to throw on the second call. I submitted 30/30/40 and got "Total 100 / 100: A". Then I submitted 10/10/empty. The exception went to the console and the box **still said "Total 100 / 100: A (GPA 4.00)."** with class `result ok`.
- **Minimal fix:** Wrap lines 36-37 in `try { … } catch { show(doc, 'bad', 'Something went wrong. Please check your numbers and try again.'); return null; }`. You can also clear the result box at the start of `runForm`, and use `KIND[r.status] ?? 'bad'`.

### F2 – Testing – **Medium** – Important boundaries in "need" mode are not tested
- **Evidence:** `src/grade.js:27-28` (`round1(...)` and `need > MAX.final`). In `tests/cases.json`, no case needs **exactly 40**, and no case needs a **decimal** final score.
- **Why it matters:** Two realistic bugs pass your whole test suite:
  - **Mutation 1:** I changed `need > MAX.final` to `>=`. The result was **29/29 pass**, but 25+25 with target A- would then wrongly say "not possible" (the correct answer is "need 40").
  - **Mutation 3:** I removed `round1` on `need`. The result was **29/29 pass**, but 25.1+25.2 with target B would show "need at least 29.700000000000003".
  - (Mutation 2, a wrong "best" letter, was caught: 2 tests failed.)
- **Reproduce:** Make either change in a copy of `src/grade.js` and run `npx vitest run`.
- **Minimal fix:** Add these cases to `cases.json`:
  - `25/25/''/A-` → "You need at least 40 / 40 on the final for A-."
  - `25,1/25.2/''/B` → "You need at least 29.7 / 40 on the final for B."
  - `15/14.9/''/B` → not admitted, checked in need mode
  - `25/24.9/''/A-` → impossible, best B+

### F3 – Input handling – **Low-Medium** – Empty or unknown target silently becomes "D"
- **Evidence:** `src/validate.js:33`: `String(raw.target ?? 'D').trim() || 'D'`. But the UI default is **B** (`src/app.js:49`). In a `<select>`, any value that is not an option becomes `''`.
- **Why it matters:** The user gets a result for a grade they did not choose, with no warning. The error `UNKNOWN_LETTER` can never appear in the UI. So the UI and core suites would give **different** results for the same case if `cases.json` ever had an invalid target.
- **Reproduce (tested):** In jsdom, set `$('target').value = 'XYZ'`. The value becomes `""`. Submitting 25/25/empty shows "You need at least 20 / 40 on the final for **D**." `validate({att1:'25',att2:'25',final:'',target:''})` gives the same result.
- **Minimal fix:** Remove the `'D'` default. Treat an empty target as `REQUIRED` when the final is empty. Add one invalid-target case to `cases.json`.

### F4 – Input handling – **Low** – Error messages are misleading for negative numbers and too many decimals
- **Evidence:** `src/validate.js:4` and `src/validate.js:12-14`, with the message in `src/messages.js:8`.
- **Why it matters:** `-1` gives "must be a number like 25 or 25.5". But it *is* a number. The real problem is the range (0-30), so `OUT_OF_RANGE` is the right error. `25.55` gives the same message, but the user is not told that only one decimal is allowed. The inputs are safe; only the messages are confusing.
- **Reproduce (tested):** Enter `-1` or `25.55` in Attestation 1.
- **Minimal fix:** Check `/^-\d/` first and push `OUT_OF_RANGE`. Change the message to "…a number with at most one decimal, like 25 or 25.5".

### F5 – Failure handling / privacy – **Medium (partly a guess)** – No-JavaScript fallback sends grades in the URL
- **Evidence:** `index.html:36`: `<form id="form" novalidate>` has no `action`, no `method` and no disabled state. `index.html:68` loads a **module** script. `index.html:66` says "Nothing is saved or sent anywhere." There is no README and no `<noscript>`.
- **Why it matters:** If `main.js` does not run, the browser does a normal GET submit. The page reloads as `index.html?att1=25&att2=25&final=…` with no result. This can happen with JS disabled, a load error, or opening the file directly. The grades then go into browser history and, if the page is hosted, into server logs. That breaks the promise in the footer.
- **Reproduce:** Disable JavaScript and click Calculate, then look at the URL. **Guess, not tested here:** If you double-click `index.html` in Chrome, `file://` blocks module scripts (a well-known CORS rule for `file://` pages). So the same thing probably happens without disabling anything.
- **Minimal fix:** Put `disabled` on the button in HTML and enable it in `init()`. Add `<noscript>This calculator needs JavaScript.</noscript>`. Add one line to a README on how to run it (for example `python3 -m http.server`, then open `http://localhost:8000`).

### F6 – Maintainability – **Low** – Rule numbers are repeated outside `rules.js`
- **Evidence:**
  - `src/messages.js:17,19,21,23,25` hard-code `/ 60`, `/ 40`, `40 / 40`, `/ 100`, even though `MAX` is imported.
  - `index.html:35,39,44,51,64-65` repeat the limits and the whole letter scale.
  - `src/messages.js:9`: `errorText({field:'target', code:'OUT_OF_RANGE'})` returns "…from 0 to undefined." (I tested this.)
- **Why it matters:** `rules.js` is meant to be the single source of the rules. If a rule changes (a new syllabus), the logic changes but the text and the footer still show the old rule, and no test checks that.
- **Reproduce:** Change `MAX.final` or one `SCALE` min in `rules.js`. The footer and the "/ 40" texts do not change.
- **Minimal fix:** Build these strings from `MAX.final`, `MAX.att1 + MAX.att2` and `SCALE`. Fill the footer scale in `init()`, or add one test that compares the footer text with `SCALE`.

### F7 – Security (hardening, not a vulnerability) – **Low** – The CSP and the XSS test could be stronger
- **Evidence:**
  - `index.html:6` has no `base-uri`, `form-action` or `object-src`. `base-uri` and `form-action` do **not** fall back to `default-src`. `style-src 'unsafe-inline'` is needed only because of the inline `<style>` block.
  - `tests/ui.test.js:46-50` uses a payload that validation **rejects**. So it never reaches the result output path, and the error text does not include user input anyway.
- **Why it matters:** Today there is no injection point. But these directives protect you if one is added later. Your current test would still pass even if someone changed `show()` to use `innerHTML`.
- **Minimal fix:**
  - Add `base-uri 'none'; form-action 'none'; object-src 'none'` to the CSP. `form-action 'none'` also blocks the F5 GET leak.
  - Move the CSS to `style.css` and remove `'unsafe-inline'`.
  - Note: `frame-ancestors` does not work in a meta tag; it needs an HTTP header.
  - Add a test that `src/` does not use `innerHTML`, or one that injects an `<option>` with an HTML value and checks that it is rejected.

---

**Not checked (please confirm yourself):** The GPA points in `src/rules.js:8-18` (4.0 … 1.0) and the comment "from KBTU documents" are not in the rules you gave me. The real Kazakhstan scale may also have FX. I did not verify these against an official KBTU document.

**Files:** I did not edit anything in `/home/claude/a06`. My probe scripts are in `/tmp/probe`, `/tmp/probe2` and `/tmp/mut`. One side effect: the mutation runs used a symlink to your `node_modules`, so vitest updated its own result cache (`node_modules/.vite/vitest/.../results.json`). Running `npx vitest run` normally updates the same file. I ran `npx vitest run` again at the end, so the cache now matches a normal run.
