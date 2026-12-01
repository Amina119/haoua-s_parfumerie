import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import SalesPage from './SalesPage';

const fixtures = vi.hoisted(() => {
  const product = {
    id: 'p',
    name: 'Savon',
    categoryId: 'c',
    sellingPrice: 600,
    costPrice: 200,
    bundleSize: null,
    bundlePrice: null,
  };
  const sale = {
    productId: 'p',
    date: '2026-12-01',
    productName: 'Savon ancien',
    categoryName: 'Soins',
    singles: 2,
    packs: 1,
    costPrice: 200,
    sellingPrice: 350,
    bundleSize: 3,
    bundlePrice: 1000,
  };
  return { product, sale };
});
vi.mock('../hooks/useAuth', () => ({ useAuth: () => ({ user: { uid: 'owner' } }) }));
vi.mock('../hooks/useShop', () => ({
  useCategories: () => ({ rows: [{ id: 'c', name: 'Soins' }] }),
  useProducts: () => ({ rows: [fixtures.product] }),
  useDailySales: () => ({ rows: [fixtures.sale] }),
}));
vi.mock('react-router-dom', () => ({ useOutletContext: () => ({ runWrite: (fn) => fn() }) }));
vi.mock('../services/shop', () => ({ changeSale: vi.fn() }));
import { changeSale } from '../services/shop';

it('keeps the first-sale bundle after a price edit and keeps the full footer while searching', () => {
  render(<SalesPage />);
  expect(screen.getByText('Savon ancien')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Augmenter : Lots (3 pour 1 000 FCFA)' }));
  expect(changeSale).toHaveBeenCalledWith(
    'owner',
    expect.any(String),
    fixtures.product,
    'Soins',
    fixtures.sale,
    'packs',
    1,
  );
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'parfum' } });
  expect(screen.queryByText('Savon ancien')).not.toBeInTheDocument();
  const footer = within(screen.getByLabelText('Totaux du jour'));
  expect(footer.getByText('5')).toBeVisible();
  expect(footer.getByText('1 700 FCFA')).toBeVisible();
  expect(footer.getByText('700 FCFA')).toBeVisible();
});
