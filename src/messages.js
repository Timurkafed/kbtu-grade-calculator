// User-facing output only: result objects and error codes become short English text.
import { MAX, ADMISSION_MIN, FINAL_F, FINAL_MIN } from './rules.js';

const ATT_MAX = MAX.att1 + MAX.att2;
const TOTAL_MAX = ATT_MAX + MAX.final;

const FIELD = { att1: 'Attestation 1', att2: 'Attestation 2', final: 'Final exam', target: 'Target grade' };

export function errorText({ field, code }) {
  if (code === 'REQUIRED') return `${FIELD[field]} is required.`;
  if (code === 'NOT_A_NUMBER') return `${FIELD[field]} must be a number like 25 or 25.5.`;
  if (code === 'OUT_OF_RANGE' && MAX[field] !== undefined) return `${FIELD[field]} must be from 0 to ${MAX[field]}.`;
  if (code === 'UNKNOWN_LETTER') return 'Choose a target grade from the list.';
  return 'Check this field.';
}

export function resultText(r) {
  switch (r.status) {
    case 'NOT_ADMITTED':
      return `F, retake (summer term): not admitted to the final, attestations ${r.admission} / ${ATT_MAX}, at least ${ADMISSION_MIN} needed.`;
    case 'NEED':
      return `You need at least ${r.need} / ${MAX.final} on the final for ${r.target}.`;
    case 'IMPOSSIBLE':
      return `${r.target} is not possible any more. Best possible with ${MAX.final} / ${MAX.final}: ${r.best}.`;
    case 'FAILED_FINAL':
      return `F, retake (summer term): the final is below ${FINAL_F} / ${MAX.final} (total ${r.total}).`;
    case 'FX_RESIT':
      return `FX, final exam re-sit: the final is below ${FINAL_MIN} / ${MAX.final} (total ${r.total}).`;
    case 'RESULT':
      return `Total ${r.total} / ${TOTAL_MAX}: ${r.letter} (GPA ${r.gpa.toFixed(2)}).`;
    default:
      return 'Something went wrong.';
  }
}
