// @vitest-environment node
import { readFileSync } from 'node:fs';
import { read, utils, write } from 'xlsx';
import { expect, it } from 'vitest';
import { readProductSheet, validateProductRows } from './productImport';

const categories = [{ id: 's', name: 'Savons' }];
function workbook() {
  return read(readFileSync('public/modele-produits.xlsx'), { type: 'buffer' });
}
const parse = (b) => readProductSheet(write(b, { type: 'buffer', bookType: 'xlsx' }));
it('imports actual template columns, preserves blank lines and ignores the examples sheet', () => {
  const b = workbook();
  expect(() => parse(b)).toThrow(/aucun produit/);
  utils.sheet_add_aoa(
    b.Sheets.Produits,
    [['Karité', ' savons ', 0, 0, 350, null, null], [], ['Lot', 'SAVONS', 12, 200, 350, 3, 1000]],
    { origin: 'A2' },
  );
  const { entries, errors } = validateProductRows(parse(b), categories, []);
  expect(errors).toEqual([]);
  expect(entries.map((e) => e.line)).toEqual([2, 4]);
  expect(entries[0].fields).toMatchObject({
    name: 'Karité',
    categoryId: 's',
    stock: 0,
    costPrice: 0,
    bundleSize: null,
  });
  expect(entries[1].fields).toMatchObject({ stock: 12, bundlePrice: 1000 });
});
it('reports duplicates, incomplete bundles, unknown categories and invalid quantities by Excel line', () => {
  const b = workbook();
  utils.sheet_add_aoa(
    b.Sheets.Produits,
    [
      ['Test', 'Savons', 2, 100, 150],
      ['test', 'Savons', 2, 100, 150],
      ['Autre', 'Savons', 2, 100, 150, 3],
      ['Huile', 'Inconnue', 2, 100, 150],
      ['Vide', 'Savons', null, 100, 150],
      ['Existant', 'Savons', 2, 100, 150],
    ],
    { origin: 'A2' },
  );
  const { errors } = validateProductRows(parse(b), categories, [
    { name: 'Existant', categoryId: 's' },
  ]);
  expect(errors.map((s) => s.split(' :')[0])).toEqual([
    'Ligne 3',
    'Ligne 4',
    'Ligne 5',
    'Ligne 6',
    'Ligne 7',
  ]);
});
it('rejects formula cells and does not silently truncate overlong workbooks', () => {
  const b = workbook();
  utils.sheet_add_aoa(b.Sheets.Produits, [['Savon', 'Savons', 2, 100, 200]], { origin: 'A2' });
  b.Sheets.Produits.C2.f = '1+1';
  expect(() => parse(b)).toThrow(/formules/);
  utils.sheet_add_aoa(b.Sheets.Produits, [['Encore']], { origin: 'A504' });
  expect(() => parse(b)).toThrow(/500/);
});
