import { utils, writeFile } from 'xlsx';
import { saleTotals } from './pricing';
import { columns as importColumns } from './productImport';

const byName = (a, b) => a.name.localeCompare(b.name, 'fr');

/**
 * Backup of the catalog and stock. The « Produits » sheet uses the import template
 * columns so the file can be re-imported. @param {object[]} categories @param {object[]} products @param {string} date
 */
export function catalogWorkbook(categories, products, date) {
  const names = new Map(categories.map((c) => [c.id, c.name]));
  const sorted = (archived) =>
    products
      .filter((p) => !!p.archived === archived)
      .map((p) => ({ ...p, category: names.get(p.categoryId) ?? '' }))
      .sort((a, b) => a.category.localeCompare(b.category, 'fr') || byName(a, b));
  const row = (p) => [
    p.name,
    p.category,
    p.stock ?? null,
    p.costPrice,
    p.sellingPrice,
    p.bundleSize ?? null,
    p.bundlePrice ?? null,
  ];
  const active = sorted(false);
  const book = utils.book_new();
  utils.book_append_sheet(
    book,
    utils.aoa_to_sheet([importColumns, ...active.map(row)]),
    'Produits',
  );
  utils.book_append_sheet(
    book,
    utils.aoa_to_sheet([
      ['Catégorie', 'Produits actifs', 'Unités en stock', 'Valeur du stock (achat, FCFA)'],
      ...[...categories].sort(byName).map((c) => {
        const rows = active.filter((p) => p.categoryId === c.id);
        return [
          c.name,
          rows.length,
          rows.reduce((n, p) => n + (p.stock ?? 0), 0),
          rows.reduce((n, p) => n + (p.stock ?? 0) * p.costPrice, 0),
        ];
      }),
    ]),
    'Catégories',
  );
  utils.book_append_sheet(
    book,
    utils.aoa_to_sheet([importColumns, ...sorted(true).map(row)]),
    'Produits archivés',
  );
  utils.book_append_sheet(
    book,
    utils.aoa_to_sheet([
      ['Sauvegarde du', date],
      [],
      ['La feuille « Produits » peut être réimportée via Produits → Importer depuis Excel.'],
      ['Les catégories doivent exister avant l’import. Un stock vide signifie « à renseigner ».'],
    ]),
    'Informations',
  );
  return book;
}

/** Download the catalog backup. @param {object[]} categories @param {object[]} products @param {string} date */
export function exportCatalog(categories, products, date) {
  writeFile(
    catalogWorkbook(categories, products, date),
    `haoua-s_parfumerie_catalogue_${date}.xlsx`,
  );
}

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
