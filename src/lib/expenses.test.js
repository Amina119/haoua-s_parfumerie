import { expect, it } from 'vitest';
import { utils } from 'xlsx';
import { sortExpenses, summarizeExpenses, validExpense } from './expenses';
import { reportWorkbook } from './workbook';
import { summarize } from './pricing';

const rent = { date: '2026-12-01', category: 'Loyer', label: 'Décembre', amount: 50000 };
const taxi = { date: '2026-12-05', category: 'Transport', label: '', amount: 1500 };
const moto = { date: '2026-12-08', category: 'Transport', label: 'Livraison', amount: 1000 };

it('accepts whole positive FCFA amounts in a known category only', () => {
  expect(validExpense(rent)).toBe(true);
  expect(validExpense(taxi)).toBe(true);
  for (const bad of [
    { amount: 0 },
    { amount: -5 },
    { amount: 10.5 },
    { category: 'Vacances' },
    { date: '2026-02-30' },
    { label: 'x'.repeat(121) },
  ])
    expect(validExpense({ ...rent, ...bad })).toBe(false);
});

it('totals by category in list order and sorts most recent first', () => {
  expect(summarizeExpenses([taxi, rent, moto])).toEqual({
    total: 52500,
    categories: [
      { category: 'Loyer', amount: 50000 },
      { category: 'Transport', amount: 2500 },
    ],
  });
  expect(summarizeExpenses([])).toEqual({ total: 0, categories: [] });
  expect(sortExpenses([rent, moto, taxi])).toEqual([moto, taxi, rent]);
});

it('adds expenses and net profit to the Excel report', () => {
  const sale = {
    productId: 'p',
    productName: 'Savon',
    categoryName: 'Soins',
    date: '2026-12-01',
    costPrice: 250,
    sellingPrice: 350,
    bundleSize: null,
    bundlePrice: null,
    singles: 10,
    packs: 0,
  };
  const book = reportWorkbook(summarize([sale]), [sale], '2026-12-01', '2026-12-31', [rent, taxi]);
  const sheet = (name) => utils.sheet_to_json(book.Sheets[name], { header: 1 });
  expect(sheet('Résumé')[1]).toEqual(['2026-12-01', '2026-12-31', 3500, 1000, 10, 51500, -50500]);
  expect(sheet('Dépenses').slice(1, 3)).toEqual([
    ['2026-12-01', 'Loyer', 'Décembre', 50000],
    ['2026-12-05', 'Transport', '', 1500],
  ]);
  expect(sheet('Dépenses').at(-1)).toEqual(['', 'Total', '', 51500]);
});
