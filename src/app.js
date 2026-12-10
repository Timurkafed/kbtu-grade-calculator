// UI layer: reads the form, calls validate() and calculate(), shows text. No grading rules here.
import { validate } from './validate.js';
import { calculate } from './grade.js';
import { errorText, resultText } from './messages.js';
import { LETTERS, SCALE } from './rules.js';

const FIELDS = ['att1', 'att2', 'final', 'target'];
const KIND = { RESULT: 'ok', NEED: 'info', IMPOSSIBLE: 'bad', NOT_ADMITTED: 'bad', FAILED_FINAL: 'bad', FX_RETAKE: 'bad' };

function show(doc, kind, text) {
  const out = doc.getElementById('result');
  out.className = `result ${kind}`;
  out.textContent = text; // textContent only: user input is never inserted as HTML
}

function clearErrors(doc) {
  FIELDS.forEach((f) => {
    doc.getElementById(`err-${f}`).textContent = '';
    doc.getElementById(f).removeAttribute('aria-invalid');
  });
}

/** One full calculation from the current form values. Returns the result object (or null on invalid input). */
export function runForm(doc, calc = calculate) {
  clearErrors(doc);
  const raw = Object.fromEntries(FIELDS.map((f) => [f, doc.getElementById(f).value]));
  const checked = validate(raw);
  if (!checked.ok) {
    checked.errors.forEach((e) => {
      doc.getElementById(`err-${e.field}`).textContent = errorText(e);
      doc.getElementById(e.field).setAttribute('aria-invalid', 'true');
    });
    show(doc, 'bad', 'Please fix the fields marked in red.');
    return null;
  }
  try {
    const r = calc(checked.values);
    show(doc, KIND[r.status] ?? 'bad', resultText(r));
    return r;
  } catch {
    // Never leave an old grade on screen after a failure (AI review F1).
    show(doc, 'bad', 'Something went wrong. Please check your numbers and try again.');
    return null;
  }
}

export function init(doc) {
  const select = doc.getElementById('target');
  LETTERS.forEach((l) => {
    const o = doc.createElement('option');
    o.value = l;
    o.textContent = l;
    select.append(o);
  });
  select.value = 'B';
  // The letter scale in the footer is built from rules.js, not typed twice (AI review F6).
  doc.getElementById('scale').textContent = SCALE.filter((s) => s.letter !== 'F').map((s) => `${s.letter} ${s.min}`).join(', ');
  // The button works only when this script runs, so a no-JS submit cannot put grades in the URL (AI review F5).
  doc.querySelector('#form button').disabled = false;
  doc.getElementById('form').addEventListener('submit', (e) => {
    e.preventDefault();
    runForm(doc);
  });
}
