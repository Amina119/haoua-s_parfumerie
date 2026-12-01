import { utils, write } from 'xlsx';
import { columns } from '../src/lib/productImport.js';
import { writeFileSync } from 'node:fs';

const book = utils.book_new();
const products = utils.aoa_to_sheet([columns]);
products['!cols'] = columns.map((c) => ({ wch: Math.max(c.length + 3, 22) }));
utils.book_append_sheet(book, products, 'Produits');
const help = utils.aoa_to_sheet([
  ['Mode d’emploi'],
  ['Saisissez vos produits dans la feuille Produits, un produit par ligne.'],
  ['Conservez les sept en-têtes. Indiquez une catégorie existante dans la boutique.'],
  ['Stock en unités et prix en FCFA : nombres entiers, sans symbole ni formule.'],
  ['Sans lot, laissez les deux dernières cases vides. Maximum : 500 lignes par fichier.'],
  ['Les exemples ci-dessous ne seront pas importés.'],
  [],
  columns,
  ['Savon karité', 'Savons', 24, 250, 350, 3, 1000],
  ['Huile parfumée', 'Huiles', 10, 1500, 2500, null, null],
]);
help['!cols'] = [{ wch: 88 }, ...products['!cols'].slice(1)];
utils.book_append_sheet(book, help, 'Instructions');
writeFileSync(
  new URL('../public/modele-produits.xlsx', import.meta.url),
  write(book, { type: 'buffer', bookType: 'xlsx' }),
);
