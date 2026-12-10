// User-facing output only: result objects and error codes become short English text.
import { MAX, ADMISSION_MIN, FINAL_MIN } from './rules.js';

const FIELD = { att1: 'Attestation 1', att2: 'Attestation 2', final: 'Final exam', target: 'Target grade' };

export function errorText({ field, code }) {
  if (code === 'REQUIRED') return `${FIELD[field]} is required.`;
  if (code === 'NOT_A_NUMBER') return `${FIELD[field]} must be a number like 25 or 25.5.`;
  if (code === 'OUT_OF_RANGE') return `${FIELD[field]} must be from 0 to ${MAX[field]}.`;
  if (code === 'UNKNOWN_LETTER') return 'Choose a target grade from the list.';
  return 'Check this field.';
}

export function resultText(r) {
  switch (r.status) {
    case 'NOT_ADMITTED':
      return `Not admitted to the final: attestations ${r.admission} / 60, at least ${ADMISSION_MIN} needed.`;
    case 'NEED':
      return `You need at least ${r.need} / 40 on the final for ${r.target}.`;
    case 'IMPOSSIBLE':
      return `${r.target} is not possible any more. Best possible with 40 / 40: ${r.best}.`;
    case 'FAILED_FINAL':
      return `F: the final is below ${FINAL_MIN} / 40 (total ${r.total}).`;
    case 'RESULT':
      return `Total ${r.total} / 100: ${r.letter} (GPA ${r.gpa.toFixed(2)}).`;
    default:
      return 'Something went wrong.';
  }
}
