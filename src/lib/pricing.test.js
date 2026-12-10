import { describe, it, expect } from 'vitest';
import { validPrices, saleTotals, summarize } from './pricing';
import { reportRange } from './report';
import { reportWorkbook } from './workbook';

const row = {
  productId: 'p',
  productName: 'Savon',
  categoryName: 'Soins',
  date: '2026-12-01',
  costPrice: 250,
  sellingPrice: 350,
  bundleSize: 3,
  bundlePrice: 1000,
  singles: 3,
  packs: 2,
};
describe('sales at recorded prices', () => {
  it('keeps three singles separate from two discounted packs', () => {
    expect(saleTotals(row)).toEqual({ items: 9, amount: 3050, profit: 800 });
    expect(saleTotals({ ...row, singles: 0, packs: 0 })).toEqual({
      items: 0,
      amount: 0,
      profit: 0,
    });
  });
  it('allows unbundled sales and a loss but rejects packs without a price', () => {
    const simple = { ...row, bundleSize: null, bundlePrice: null, sellingPrice: 200, packs: 0 };
    expect(saleTotals(simple).profit).toBe(-150);
    expect(() => saleTotals({ ...simple, packs: 1 })).toThrow();
    for (const invalid of [
      { bundleSize: 1 },
      { bundlePrice: 0 },
      { bundleSize: null },
      { bundlePrice: null },
      { costPrice: 0.5 },
      { sellingPrice: -1 },
    ])
      expect(validPrices({ ...row, ...invalid })).toBe(false);
    expect(() => saleTotals({ ...row, singles: -1 })).toThrow();
  });
  it('sums each day at its own price, exports numeric cells and ignores zero counters', () => {
    const sales = [
      row,
      {
        ...row,
        date: '2026-12-02',
        productName: 'Nouveau nom',
        sellingPrice: 500,
        singles: 1,
        packs: 0,
      },
      { ...row, singles: 0, packs: 0 },
    ];
    const report = summarize(sales);
    expect(report.products).toHaveLength(1);
    expect(report.totals).toEqual({ items: 10, amount: 3550, profit: 1050 });
    const book = reportWorkbook(report, sales, row.date, sales[1].date);
    expect(book.SheetNames).toEqual(['Résumé', 'Détail', 'Dépenses', 'Corrections de stock']);
    expect(book.Sheets['Résumé'].C2).toMatchObject({ t: 'n', v: 3550 });
    expect(book.Sheets['Détail'].G2).toMatchObject({ t: 'n', v: 3050 });
    expect(book.Sheets['Détail'].G4).toBeUndefined();
  });
  it('starts the week on Monday across a year boundary', () => {
    expect(reportRange('week', '2027-01-03')).toEqual(['2026-12-28', '2027-01-03']);
    expect(reportRange('month', '2027-01-03')).toEqual(['2027-01-01', '2027-01-03']);
  });
});
