// @vitest-environment jsdom
// Tests written from the AI code review (docs/ai/answer-01-code-review.md). Several FAIL before the fixes.
import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { validate } from '../src/validate.js';
import { calculate } from '../src/grade.js';
import { errorText, resultText } from '../src/messages.js';
import { init, runForm } from '../src/app.js';

const html = readFileSync(resolve(__dirname, '../index.html'), 'utf8');
const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));
const $ = (id) => document.getElementById(id);
const out = (input) => {
  const v = validate(input);
  return v.ok ? resultText(calculate(v.values)) : 'ERRORS: ' + v.errors.map(errorText).join(' | ');
};

describe('F2: need-mode boundaries (kill the surviving mutants)', () => {
  it('needs exactly 40 -> still possible', () => {
    expect(out({ att1: '25', att2: '25', final: '', target: 'A-' })).toBe('You need at least 40 / 40 on the final for A-.');
  });
  it('decimal need is rounded to one decimal', () => {
    expect(out({ att1: '25,1', att2: '25.2', final: '', target: 'B' })).toBe('You need at least 29.7 / 40 on the final for B.');
  });
  it('not admitted is checked in need mode too; impossible case reports the best letter', () => {
    expect(out({ att1: '15', att2: '14.4', final: '', target: 'B' })).toMatch(/^F, retake \(summer term\): not admitted/);
    expect(out({ att1: '25', att2: '24.9', final: '', target: 'A-' })).toBe('A- is not possible any more. Best possible with 40 / 40: B+.');
  });
});

describe('F3: empty or unknown target is an error, not a silent "D"', () => {
  it('empty target with an empty final asks for a target', () => {
    expect(out({ att1: '25', att2: '25', final: '', target: '' })).toBe('ERRORS: Target grade is required.');
  });
  it('unknown target is rejected', () => {
    expect(out({ att1: '25', att2: '25', final: '', target: 'XYZ' })).toBe('ERRORS: Choose a target grade from the list.');
  });
});

describe('F4: negative numbers are an out-of-range error', () => {
  it('-1 says "from 0 to 30"', () => {
    expect(out({ att1: '-1', att2: '25', final: '30', target: 'B' })).toBe('ERRORS: Attestation 1 must be from 0 to 30.');
  });
});

describe('F1, F5, F7: UI failure handling and page hardening', () => {
  beforeEach(() => { document.body.innerHTML = body; init(document); });

  it('F1: if the calculation throws, the old result is replaced by an error message', () => {
    for (const [k, v] of Object.entries({ att1: '30', att2: '30', final: '40' })) $(k).value = v;
    runForm(document);
    expect($('result').textContent).toMatch(/^Total 100/);
    $('final').value = '';
    runForm(document, () => { throw new Error('broken rules'); });
    expect($('result').className).toBe('result bad');
    expect($('result').textContent).toBe('Something went wrong. Please check your numbers and try again.');
  });
  it('F5: the button is disabled in HTML and enabled by the script; there is a <noscript> note', () => {
    expect(html).toMatch(/<button[^>]*disabled/);
    expect(html).toMatch(/<noscript>/);
    expect(document.querySelector('button').disabled).toBe(false);
  });
  it('F7: CSP blocks form posting, <base> changes and plugins', () => {
    expect(html).toMatch(/form-action 'none'/);
    expect(html).toMatch(/base-uri 'none'/);
    expect(html).toMatch(/object-src 'none'/);
  });
  it('F7: no HTML sinks anywhere in src/', () => {
    for (const f of ['app.js', 'main.js', 'messages.js', 'grade.js', 'validate.js', 'rules.js']) {
      expect(readFileSync(resolve(__dirname, '../src', f), 'utf8')).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/);
    }
  });
});

describe('Rule change from the owner (10 Dec): admission 29.5, F below 9.5, FX below 19.5', () => {
  it('final exactly 9.5 is FX, not F', () => {
    expect(out({ att1: '30', att2: '30', final: '9.5', target: 'B' })).toBe('FX, final exam re-sit: the final is below 19.5 / 40 (total 69.5).');
  });
  it('attestations exactly 29.5 are admitted', () => {
    expect(out({ att1: '15', att2: '14.5', final: '', target: 'D' })).toBe('You need at least 20.5 / 40 on the final for D.');
  });
});
