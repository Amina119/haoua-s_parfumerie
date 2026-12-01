import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { utils, write } from 'xlsx';
import ProductImport from './ProductImport';
import { columns } from '../lib/productImport';
import { saveProduct } from '../services/shop';

vi.mock('../services/shop', () => ({ saveProduct: vi.fn().mockResolvedValue(undefined) }));

it('creates nothing before confirmation, then sends each stock row through the product service', async () => {
  const close = vi.fn();
  render(
    <ProductImport
      uid="owner"
      categories={[{ id: 'cat', name: 'Savons' }]}
      products={[]}
      runWrite={(fn) => fn()}
      onClose={close}
    />,
  );
  const book = utils.book_new();
  utils.book_append_sheet(
    book,
    utils.aoa_to_sheet([
      columns,
      ['A', 'Savons', 8, 100, 150],
      ['B', 'Savons', 12, 200, 300, 3, 850],
    ]),
    'Produits',
  );
  const bytes = write(book, { type: 'array', bookType: 'xlsx' });
  const file = { name: 'catalogue.xlsx', size: bytes.byteLength, arrayBuffer: async () => bytes };
  fireEvent.change(screen.getByLabelText('Fichier Excel (.xlsx)'), { target: { files: [file] } });
  await screen.findByText('Aperçu : 2 produit(s)');
  expect(saveProduct).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Confirmer l’import' }));
  expect(saveProduct).toHaveBeenCalledTimes(2);
  expect(saveProduct).toHaveBeenLastCalledWith(
    'owner',
    null,
    expect.objectContaining({ categoryId: 'cat', stock: 12, bundlePrice: 850 }),
  );
  expect(close).toHaveBeenCalledOnce();
});
