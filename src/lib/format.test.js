import { describe, expect, it } from 'vitest';
import { formatFCFA, formatInteger } from './format';

describe('formatFCFA', () => {
  it.each([
    [0, '0 FCFA'],
    [350, '350 FCFA'],
    [1000, '1 000 FCFA'],
    [12500, '12 500 FCFA'],
    [1234567, '1 234 567 FCFA'],
    [-1500, '-1 500 FCFA'],
  ])('formats %d as "%s"', (input, expected) => {
    expect(formatFCFA(input)).toBe(expected);
  });

  it('rounds non-integers', () => {
    expect(formatFCFA(999.6)).toBe('1 000 FCFA');
  });

  it.each([NaN, Infinity, '1000', null, undefined])('throws on %s', (v) => {
    expect(() => formatFCFA(v)).toThrow(TypeError);
  });
});

describe('formatInteger', () => {
  it('groups thousands with spaces', () => {
    expect(formatInteger(100000)).toBe('100 000');
  });
});
