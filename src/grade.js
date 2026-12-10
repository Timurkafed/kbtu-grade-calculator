// Core grading logic. Pure functions: numbers in, plain result object out. No DOM, no text.
import { ADMISSION_MIN, FINAL_F, FINAL_MIN, MAX, SCALE } from './rules.js';

/** Scores have at most one decimal, so round sums to 0.1 (25.1 + 25.2 must be 50.3, not 50.300000000000004). */
export const round1 = (x) => Math.round(x * 10) / 10;

/** Letter for a total. No rounding up: 89.9 is still B+. */
export function letterFor(total) {
  return SCALE.find((s) => total >= s.min);
}

/**
 * @param {{att1:number, att2:number, final:number|null, target:string}} v  validated values
 * @returns one of:
 *   {status:'NOT_ADMITTED', admission}
 *   {status:'NEED', admission, target, need}            final not entered yet: minimum final score for the target
 *   {status:'IMPOSSIBLE', admission, target, best}      target cannot be reached even with 40 on the final
 *   {status:'FAILED_FINAL', admission, final, total}    final below 9.5 -> F (the course is retaken in the summer term)
 *   {status:'FX_RETAKE', admission, final, total}       final from 9.5 to below 19.5 -> FX, the final can be retaken
 *   {status:'RESULT', admission, final, total, letter, gpa}
 */
export function calculate(v) {
  const admission = round1(v.att1 + v.att2);
  if (admission < ADMISSION_MIN) return { status: 'NOT_ADMITTED', admission };

  if (v.final === null) {
    const targetMin = SCALE.find((s) => s.letter === v.target).min;
    const need = round1(Math.max(FINAL_MIN, targetMin - admission));
    if (need > MAX.final) {
      return { status: 'IMPOSSIBLE', admission, target: v.target, best: letterFor(round1(admission + MAX.final)).letter };
    }
    return { status: 'NEED', admission, target: v.target, need };
  }

  const total = round1(admission + v.final);
  if (v.final < FINAL_F) return { status: 'FAILED_FINAL', admission, final: v.final, total };
  if (v.final < FINAL_MIN) return { status: 'FX_RETAKE', admission, final: v.final, total };
  const s = letterFor(total);
  return { status: 'RESULT', admission, final: v.final, total, letter: s.letter, gpa: s.gpa };
}
