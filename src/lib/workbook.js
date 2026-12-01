import { utils, writeFile } from 'xlsx';
import { saleTotals } from './pricing';

/** Build export with numeric amounts (FCFA), not formatted strings. @param {object} report @param {object[]} sales @param {string} start @param {string} end */
export function reportWorkbook(report, sales, start, end) {
  const book = utils.book_new();
  const { amount, items, profit } = report.totals;
  utils.book_append_sheet(
    book,
    utils.aoa_to_sheet([
      ['Du', 'Au', 'Total des ventes (FCFA)', 'Bénéfice total (FCFA)', 'Articles vendus'],
      [start, end, amount, profit, items],
      [],
      ['Produit', 'Unités', 'Lots', 'Montant (FCFA)', 'Bénéfice (FCFA)'],
      ...report.products.map((p) => [p.name, p.singles, p.packs, p.amount, p.profit]),
    ]),
    'Résumé',
  );
  utils.book_append_sheet(
    book,
    utils.aoa_to_sheet([
      [
        'Date',
        'Catégorie',
        'Produit',
        'Unités',
        'Lots',
        'Articles',
        'Montant (FCFA)',
        'Bénéfice (FCFA)',
      ],
      ...sales
        .filter((s) => s.singles || s.packs)
        .map((s) => {
          const t = saleTotals(s);
          return [
            s.date,
            s.categoryName,
            s.productName,
            s.singles,
            s.packs,
            t.items,
            t.amount,
            t.profit,
          ];
        }),
    ]),
    'Détail',
  );
  return book;
}
/** Download the selected report. @param {object} report @param {object[]} sales @param {string} start @param {string} end */
export function exportReport(report, sales, start, end) {
  writeFile(
    reportWorkbook(report, sales, start, end),
    `haoua-s_parfumerie_rapport_${start}_${end}.xlsx`,
  );
}
