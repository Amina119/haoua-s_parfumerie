import { addDays } from './dates';

/** Inclusive reporting range; the business week starts on Monday. @param {string} period @param {string} today */
export function reportRange(period, today) {
  if (period === 'week')
    return [addDays(today, -((new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7)), today];
  if (period === 'month') return [today.slice(0, 8) + '01', today];
  return [today, today];
}
