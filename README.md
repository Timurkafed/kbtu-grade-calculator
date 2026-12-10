# KBTU Grade Calculator (Assignment #06)

Software Engineering, Assignment #06, Fedorov Timur, practice group Tue 09-12.

Enter attestation 1 and 2 (0-30 each) and, if you have it, the final exam (0-40).
The page shows the total, the letter and the GPA points. If the final is empty, it shows the
minimum final score you need for a target letter. Rules: `src/rules.js` (check your syllabus).
Nothing is stored or sent anywhere.

## Run

ES modules do not load from `file://`, so start a small local server in this folder:

```bash
python3 -m http.server 8000     # or: npx http-server -p 8000
# open http://localhost:8000
```

## Test

```bash
npm install
npm test        # Vitest 5.1.2 + jsdom, 39 tests
```

## Structure

| Path | Job |
|---|---|
| `src/rules.js` | KBTU rules as data (limits, admission minimum, final minimum, letter scale) |
| `src/validate.js` | input validation only |
| `src/grade.js` | core logic only (pure functions) |
| `src/messages.js` | text output only |
| `src/app.js`, `src/main.js` | page: read form, show result |
| `tests/cases.json` | the common test suite, also used for the Appsmith version |
| `appsmith/` | low-code version: JS object, instructions, export |
| `security/` | SAST rules; results in `evidence/` |
