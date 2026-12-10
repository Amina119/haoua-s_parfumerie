import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import CatalogPage from './CatalogPage';
import { saveProduct } from '../services/shop';

vi.mock('../hooks/useAuth', () => ({ useAuth: () => ({ user: { uid: 'owner' } }) }));
vi.mock('../hooks/useShop', () => ({
  useCategories: () => ({
    rows: [
      { id: 'c', name: 'Savons', activeCount: 2 },
      { id: 'p', name: 'Parfums', activeCount: 0 },
    ],
  }),
  useProducts: () => ({ rows: [] }),
}));

it.each([true, false])(
  'shows each category count including zero (products view: %s)',
  (products) => {
    render(<CatalogPage products={products} />);
    for (const [category, count] of [
      ['Savons', '2 produits actifs'],
      ['Parfums', '0 produit actif'],
    ]) {
      const section = screen.getByRole('heading', { name: category }).closest('article');
      expect(within(section).getByText(count)).toBeVisible();
    }
  },
);
vi.mock('../services/shop', () => ({ saveProduct: vi.fn() }));
vi.mock('react-router-dom', () => ({
  useOutletContext: () => ({
    runWrite: (fn) => {
      fn();
      return true;
    },
  }),
}));

it('explains a blocked save, preserves the draft and submits after correction', () => {
  render(<CatalogPage products />);
  fireEvent.click(screen.getByRole('button', { name: 'Ajouter un produit' }));
  const fill = (label, value) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fill('Nom du produit', 'Savon');
  fill('Catégorie', 'c');
  fill('Prix d’achat (FCFA)', '250');
  fill('Prix de vente (FCFA)', '350');
  const save = screen.getByRole('button', { name: 'Enregistrer' });
  fireEvent.click(save);
  expect(screen.getByRole('alert')).toHaveTextContent('Saisissez le stock');
  expect(screen.getByLabelText('Stock actuel (unités)')).toHaveFocus();
  fill('Stock actuel (unités)', '5');
  fill(/Unités par lot/, '3');
  fireEvent.click(save);
  expect(screen.getByRole('alert')).toHaveTextContent('Pour vendre en lot');
  expect(saveProduct).not.toHaveBeenCalled();
  fill(/Unités par lot/, '');
  fireEvent.click(save);
  expect(saveProduct).toHaveBeenCalledWith('owner', undefined, {
    name: 'Savon',
    categoryId: 'c',
    costPrice: 250,
    sellingPrice: 350,
    bundleSize: null,
    bundlePrice: null,
    stock: 5,
    minStock: 3,
  });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
