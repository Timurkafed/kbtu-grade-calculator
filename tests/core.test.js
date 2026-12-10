// Common test suite (tests/cases.json) run against validate() + calculate() + messages.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { validate } from '../src/validate.js';
import { calculate, letterFor, round1 } from '../src/grade.js';
import { errorText, resultText } from '../src/messages.js';

const cases = JSON.parse(readFileSync(resolve(__dirname, 'cases.json'), 'utf8'));

export function outputFor(input) {
  const v = validate(input);
  if (!v.ok) return 'ERRORS: ' + v.errors.map(errorText).join(' | ');
  return resultText(calculate(v.values));
}

describe('Common suite (same cases as the Appsmith version)', () => {
  it.each(cases)('$id $type', ({ input, expected }) => {
    expect(outputFor(input)).toBe(expected);
  });
});

describe('Extra unit checks', () => {
  it('letter boundaries: 95 is A, 89.9 is B+, 49.9 is F', () => {
    expect(letterFor(95).letter).toBe('A');
    expect(letterFor(89.9).letter).toBe('B+');
    expect(letterFor(49.9).letter).toBe('F');
  });
  it('sums are rounded to one decimal', () => {
    expect(round1(25.1 + 25.2)).toBe(50.3);
  });
  it('validate does not change its input object', () => {
    const input = { att1: '25', att2: '25', final: '30', target: 'B' };
    const copy = JSON.stringify(input);
    validate(input);
    expect(JSON.stringify(input)).toBe(copy);
  });
});
