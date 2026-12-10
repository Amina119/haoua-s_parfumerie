// @vitest-environment node
import { utils, write } from 'xlsx';
import { expect, it } from 'vitest';
import { catalogWorkbook } from './workbook';
import { readProductSheet, validateProductRows } from './productImport';

const categories = [
  { id: 'h', name: 'Huiles' },
  { id: 's', name: 'Savons' },
];
const products = [
  {
    id: '1',
    name: 'Savon noir',
    categoryId: 's',
    stock: 4,
    costPrice: 250,
    sellingPrice: 350,
    bundleSize: 3,
    bundlePrice: 1000,
    archived: false,
  },
  {
    id: '2',
    name: 'Huile de coco',
    categoryId: 'h',
    stock: 2,
    costPrice: 1000,
    sellingPrice: 1500,
    bundleSize: null,
    bundlePrice: null,
    archived: false,
  },
  {
    id: '3',
    name: 'Ancien savon',
    categoryId: 's',
    stock: 0,
    costPrice: 100,
    sellingPrice: 200,
    bundleSize: null,
    bundlePrice: null,
    archived: true,
  },
];

it('exports active products sorted by category, archived ones and category totals separately', () => {
  const book = catalogWorkbook(categories, products, '2026-12-10');
  expect(book.SheetNames).toEqual(['Produits', 'Catégories', 'Produits archivés', 'Informations']);
  const sheet = (name) => utils.sheet_to_json(book.Sheets[name], { header: 1 });
  expect(sheet('Produits').slice(1)).toEqual([
    ['Huile de coco', 'Huiles', 2, 1000, 1500],
    ['Savon noir', 'Savons', 4, 250, 350, 3, 1000],
  ]);
  expect(sheet('Produits archivés').slice(1)).toEqual([['Ancien savon', 'Savons', 0, 100, 200]]);
  expect(sheet('Catégories').slice(1)).toEqual([
    ['Huiles', 1, 2, 2000],
    ['Savons', 1, 4, 1000],
  ]);
});

it('produces a « Produits » sheet that the importer accepts into an empty catalog', () => {
  const buffer = write(catalogWorkbook(categories, products, '2026-12-10'), {
    type: 'buffer',
    bookType: 'xlsx',
  });
  const { entries, errors } = validateProductRows(readProductSheet(buffer), categories, []);
  expect(errors).toEqual([]);
  expect(entries.map((e) => e.fields)).toEqual([
    {
      name: 'Huile de coco',
      categoryId: 'h',
      stock: 2,
      costPrice: 1000,
      sellingPrice: 1500,
      bundleSize: null,
      bundlePrice: null,
    },
    {
      name: 'Savon noir',
      categoryId: 's',
      stock: 4,
      costPrice: 250,
      sellingPrice: 350,
      bundleSize: 3,
      bundlePrice: 1000,
    },
  ]);
});
