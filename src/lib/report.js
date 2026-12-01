import { addDays } from './dates';

/** Inclusive reporting range; the business week starts on Monday. @param {string} period @param {string} today */
export function reportRange(period, today, offset = 0) {
  if (period === 'week') {
    const start = addDays(
      today,
      7 * offset - ((new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7),
    );
    return [start, offset === 0 ? today : addDays(start, 6)];
  }
  if (period === 'month') {
    const first = new Date(today.slice(0, 8) + '01T00:00:00Z');
    first.setUTCMonth(first.getUTCMonth() + offset);
    const start = first.toISOString().slice(0, 10);
    first.setUTCMonth(first.getUTCMonth() + 1, 0);
    return [start, offset === 0 ? today : first.toISOString().slice(0, 10)];
  }
  return [today, today];
}
