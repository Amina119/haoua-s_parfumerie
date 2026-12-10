import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import CatalogPage from './CatalogPage';
import { adjustStock } from '../services/shop';

const product = (id, name, stock, extra = {}) => ({
  id,
  name,
  categoryId: 'c',
  stock,
  costPrice: 1000,
  sellingPrice: 1500,
  bundleSize: null,
  bundlePrice: null,
  archived: false,
  ...extra,
});
vi.mock('../hooks/useAuth', () => ({ useAuth: () => ({ user: { uid: 'owner' } }) }));
vi.mock('../hooks/useShop', () => ({
  useCategories: () => ({ rows: [{ id: 'c', name: 'Parfums', activeCount: 3 }] }),
  useProducts: () => ({
    rows: [
      product('a', 'Musc', 2),
      product('b', 'Oud', 10),
      product('d', 'Ambre', 0),
      product('e', 'Rose', 5, { minStock: 6 }),
    ],
  }),
}));
vi.mock('../services/shop', () => ({ saveProduct: vi.fn(), adjustStock: vi.fn() }));
vi.mock('react-router-dom', () => ({
  useOutletContext: () => ({ runWrite: (fn) => (fn(), true) }),
}));

it('badges low stock, counts it and filters to products to reorder', () => {
  render(<CatalogPage products />);
  expect(screen.getAllByText(/· Stock faible$/)).toHaveLength(2);
  const summary = within(screen.getByLabelText('Résumé du catalogue'));
  expect(summary.getByText('Stock faible').nextSibling).toHaveTextContent('2');
  fireEvent.click(screen.getByLabelText('Stock faible ou épuisé uniquement'));
  const names = screen.getAllByRole('rowheader').map((r) => r.textContent);
  expect(names).toEqual(['AAmbre', 'MMusc', 'RRose']);
});

it('records a breakage with its reason and blocks removing more than the stock', () => {
  render(<CatalogPage products />);
  const row = screen.getByRole('rowheader', { name: /Musc/ }).closest('tr');
  fireEvent.click(within(row).getByRole('button', { name: 'Corriger le stock' }));
  const dialog = within(screen.getByRole('dialog'));
  fireEvent.change(dialog.getByLabelText('Unités à retirer'), { target: { value: '3' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Corriger le stock' }));
  expect(dialog.getByRole('alert')).toHaveTextContent('plus que le stock (2)');
  expect(adjustStock).not.toHaveBeenCalled();
  fireEvent.change(dialog.getByLabelText('Unités à retirer'), { target: { value: '1' } });
  fireEvent.change(dialog.getByLabelText('Remarque (facultatif)'), {
    target: { value: ' flacon tombé ' },
  });
  fireEvent.click(dialog.getByRole('button', { name: 'Corriger le stock' }));
  expect(adjustStock).toHaveBeenCalledWith('owner', expect.objectContaining({ id: 'a' }), {
    date: expect.any(String),
    delta: -1,
    reason: 'Casse',
    note: 'flacon tombé',
  });
});
