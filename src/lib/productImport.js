import { read, utils } from 'xlsx';
import { validPrices } from './pricing.js';

export const columns = [
  'Nom du produit',
  'Catégorie',
  'Stock (unités)',
  'Prix d’achat (FCFA)',
  'Prix de vente (FCFA)',
  'Unités par lot',
  'Prix du lot (FCFA)',
];
const maxRows = 500;
const key = (value) => value.trim().normalize('NFC').toLocaleLowerCase('fr');

/** Read the template sheet only and preserve Excel row numbers. @param {ArrayBuffer} buffer */
export function readProductSheet(buffer) {
  const book = read(buffer, {
    type: 'array',
    sheets: 'Produits',
    sheetRows: maxRows + 2,
    cellDates: true,
  });
  const sheet = book.Sheets.Produits;
  if (!sheet?.['!ref']) throw new Error('La feuille « Produits » est absente ou vide.');
  const range = utils.decode_range(sheet['!fullref'] ?? sheet['!ref']);
  if (range.e.r > maxRows)
    throw new Error(
      `Limite : ${maxRows} lignes par fichier. Scindez la liste en plusieurs fichiers.`,
    );
  const cellsAt = (r) => columns.map((_, c) => sheet[utils.encode_cell({ r, c })]);
  if (range.e.c >= columns.length || cellsAt(0).some((cell, i) => cell?.v !== columns[i]))
    throw new Error(
      'Les en-têtes ne correspondent pas au modèle. Conservez les sept colonnes dans leur ordre d’origine.',
    );
  const rows = [];
  for (let r = 1; r <= range.e.r; r++) {
    const cells = cellsAt(r);
    if (cells.some((c) => c?.f || c?.t === 'e'))
      throw new Error(`Ligne ${r + 1} : remplacez les formules ou erreurs par des valeurs.`);
    const values = cells.map((c) => (typeof c?.v === 'string' ? c.v.trim() : (c?.v ?? null)));
    if (values.some((v) => v !== null && v !== '')) rows.push({ line: r + 1, values });
  }
  if (!rows.length) throw new Error('La feuille « Produits » ne contient aucun produit.');
  return rows;
}

/** Validate against the current catalog before creating anything. @param {object[]} rows @param {object[]} categories @param {object[]} products */
export function validateProductRows(rows, categories, products) {
  const seen = new Set(
    products.filter((p) => !p.archived).map((p) => JSON.stringify([p.categoryId, key(p.name)])),
  );
  const entries = [],
    errors = [];
  const number = (v) =>
    typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : v === '' ? null : v;
  for (const { line, values } of rows) {
    const [name, category, ...numbers] = values;
    const [stock, costPrice, sellingPrice, bundleSize, bundlePrice] = numbers.map(number);
    const prices = { costPrice, sellingPrice, bundleSize, bundlePrice };
    const matches =
      typeof category === 'string' ? categories.filter((c) => key(c.name) === key(category)) : [];
    let issue;
    if (typeof name !== 'string' || !name.trim() || name.length > 120)
      issue = 'Nom du produit requis (120 caractères maximum).';
    else if (matches.length !== 1)
      issue = 'Catégorie inconnue ou ambiguë : utilisez le nom d’une catégorie existante.';
    else if (!Number.isSafeInteger(stock) || stock < 0)
      issue = 'Le stock doit être un entier positif ou nul.';
    else if (!validPrices(prices))
      issue =
        'Vérifiez les prix entiers en FCFA et le lot (quantité ≥ 2 et prix > 0, ou les deux cases vides).';
    else {
      const categoryId = matches[0].id,
        id = JSON.stringify([categoryId, key(name)]);
      if (seen.has(id))
        issue = 'Ce produit existe déjà dans la catégorie ou apparaît deux fois dans le fichier.';
      else {
        seen.add(id);
        entries.push({
          line,
          category: matches[0].name,
          fields: { name, categoryId, stock, ...prices },
        });
      }
    }
    if (issue) errors.push(`Ligne ${line} : ${issue}`);
  }
  return { entries, errors };
}
