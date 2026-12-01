import { describe, expect, it } from 'vitest';
import { addDays, formatBusinessDateLong, isValidBusinessDate, toBusinessDate } from './dates';

describe('toBusinessDate (Africa/Douala, UTC+1)', () => {
  it('returns the same day during the day', () => {
    expect(toBusinessDate(new Date('2026-12-01T10:00:00Z'))).toBe('2026-12-01');
  });

  it('switches to the next day at 23:00 UTC (00:00 in Douala)', () => {
    expect(toBusinessDate(new Date('2026-12-01T22:59:59Z'))).toBe('2026-12-01');
    expect(toBusinessDate(new Date('2026-12-01T23:00:00Z'))).toBe('2026-12-02');
  });

  it('handles month and year boundaries', () => {
    expect(toBusinessDate(new Date('2026-01-31T23:30:00Z'))).toBe('2026-02-01');
    expect(toBusinessDate(new Date('2026-12-31T23:00:00Z'))).toBe('2027-01-01');
  });

  it('has no daylight saving shift in summer', () => {
    expect(toBusinessDate(new Date('2026-07-15T22:59:00Z'))).toBe('2026-07-15');
    expect(toBusinessDate(new Date('2026-07-15T23:00:00Z'))).toBe('2026-07-16');
  });
});

describe('isValidBusinessDate', () => {
  it.each(['2026-12-01', '2024-02-29'])('accepts %s', (v) => {
    expect(isValidBusinessDate(v)).toBe(true);
  });

  it.each(['2026-02-29', '2026-13-01', '2026-1-1', '01/12/2026', '', null, 20261201])(
    'rejects %s',
    (v) => {
      expect(isValidBusinessDate(v)).toBe(false);
    },
  );
});

describe('addDays', () => {
  it('adds and subtracts across month/year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
    expect(addDays('2026-12-01', 0)).toBe('2026-12-01');
  });

  it('throws on invalid input', () => {
    expect(() => addDays('2026-02-30', 1)).toThrow(RangeError);
  });
});

describe('formatBusinessDateLong', () => {
  it('formats in French regardless of device timezone', () => {
    expect(formatBusinessDateLong('2026-12-01')).toBe('mardi 1 décembre 2026');
  });
});
