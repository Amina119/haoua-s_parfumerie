import { expect, it } from 'vitest';
import { reportRange } from './report';

it('returns a full previous Monday–Sunday week across New Year', () => {
  expect(reportRange('week', '2027-01-04', -1)).toEqual(['2026-12-28', '2027-01-03']);
});
it('returns complete previous months, including leap day and December', () => {
  expect(reportRange('month', '2024-03-31', -1)).toEqual(['2024-02-01', '2024-02-29']);
  expect(reportRange('month', '2027-02-01', -2)).toEqual(['2026-12-01', '2026-12-31']);
});
