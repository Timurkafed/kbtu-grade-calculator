// Input validation only. Turns raw form text into numbers or a list of errors. No grading logic here.
import { MAX, LETTERS } from './rules.js';

const NUMBER = /^\d{1,3}([.,]\d)?$/; // 0-999 with at most one decimal; comma or dot ("25,5" is common in Kazakhstan)

function parseScore(raw, field, required, errors) {
  const text = String(raw ?? '').trim();
  if (text === '') {
    if (required) errors.push({ field, code: 'REQUIRED' });
    return null;
  }
  if (!NUMBER.test(text)) {
    errors.push({ field, code: 'NOT_A_NUMBER' });
    return null;
  }
  const value = Number(text.replace(',', '.'));
  if (value > MAX[field]) {
    errors.push({ field, code: 'OUT_OF_RANGE' });
    return null;
  }
  return value;
}

/**
 * @param {{att1?: string, att2?: string, final?: string, target?: string}} raw  text from the form
 * @returns {{ok: true, values: {att1:number, att2:number, final:number|null, target:string}} | {ok: false, errors: {field:string, code:string}[]}}
 */
export function validate(raw) {
  const errors = [];
  const att1 = parseScore(raw.att1, 'att1', true, errors);
  const att2 = parseScore(raw.att2, 'att2', true, errors);
  const final = parseScore(raw.final, 'final', false, errors);
  const target = String(raw.target ?? 'D').trim() || 'D';
  if (!LETTERS.includes(target)) errors.push({ field: 'target', code: 'UNKNOWN_LETTER' });
  if (errors.length) return { ok: false, errors };
  return { ok: true, values: { att1, att2, final, target } };
}
