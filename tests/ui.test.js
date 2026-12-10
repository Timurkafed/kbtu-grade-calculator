// @vitest-environment jsdom
// The same common cases, typed into the real page (index.html) and checked on screen. Also repeated use.
import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { init } from '../src/app.js';

const html = readFileSync(resolve(__dirname, '../index.html'), 'utf8');
const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));
const cases = JSON.parse(readFileSync(resolve(__dirname, 'cases.json'), 'utf8'));
const $ = (id) => document.getElementById(id);

function fill(input) {
  for (const [k, v] of Object.entries(input)) $(k).value = v;
  $('form').dispatchEvent(new Event('submit', { cancelable: true }));
}
function screenText() {
  const errs = ['att1', 'att2', 'final', 'target'].map((f) => $(`err-${f}`).textContent).filter(Boolean);
  return errs.length ? 'ERRORS: ' + errs.join(' | ') : $('result').textContent;
}

beforeEach(() => {
  document.body.innerHTML = body;
  init(document);
});

describe('UI: common suite on the real page', () => {
  it.each(cases)('$id $type', ({ input, expected }) => {
    fill(input);
    expect(screenText()).toBe(expected);
  });
});

describe('UI: repeated operations and error feedback', () => {
  it('repeated clicks give the same result; changing a value updates it; errors are cleared after a fix', () => {
    fill({ att1: '25', att2: '25', final: '35', target: 'B' });
    fill({ att1: '25', att2: '25', final: '35', target: 'B' });
    expect($('result').textContent).toBe('Total 85 / 100: B+ (GPA 3.33).');
    fill({ att1: '31', att2: '25', final: '35', target: 'B' });
    expect($('att1').getAttribute('aria-invalid')).toBe('true');
    expect($('result').textContent).toBe('Please fix the fields marked in red.');
    fill({ att1: '30', att2: '25', final: '35', target: 'B' });
    expect($('err-att1').textContent).toBe('');
    expect($('result').textContent).toBe('Total 90 / 100: A- (GPA 3.67).');
  });
  it('HTML typed into a field is shown as text, never run', () => {
    fill({ att1: '<img src=x onerror=alert(1)>', att2: '20', final: '', target: 'B' });
    expect(document.querySelector('img')).toBeNull();
    expect($('err-att1').textContent).toBe('Attestation 1 must be a number like 25 or 25.5.');
  });
});
