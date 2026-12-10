import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import ExpensesPage from './ExpensesPage';

vi.mock('../hooks/useAuth', () => ({ useAuth: () => ({ user: { uid: 'owner' } }) }));
vi.mock('../hooks/useShop', () => ({
  useExpenses: () => ({
    rows: [
      { id: 'a', date: '2026-12-01', category: 'Loyer', label: 'Décembre', amount: 50000 },
      { id: 'b', date: '2026-12-03', category: 'Transport', label: '', amount: 1500 },
    ],
  }),
}));
vi.mock('react-router-dom', () => ({
  useOutletContext: () => ({ runWrite: (fn) => (fn(), true) }),
}));
vi.mock('../services/shop', () => ({ saveExpense: vi.fn(), removeExpense: vi.fn() }));
import { saveExpense, removeExpense } from '../services/shop';

it('shows monthly totals, adds an expense and confirms before deleting', () => {
  render(<ExpensesPage />);
  const totals = within(screen.getByLabelText('Dépenses du mois'));
  expect(totals.getByText('51 500 FCFA')).toBeVisible();
  expect(totals.getByText('1 500 FCFA')).toBeVisible();

  fireEvent.click(screen.getByRole('button', { name: 'Ajouter une dépense' }));
  fireEvent.change(screen.getByLabelText('Type de dépense'), { target: { value: 'Électricité' } });
  fireEvent.change(screen.getByLabelText('Montant (FCFA)'), { target: { value: '0' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  expect(screen.getByRole('alert')).toHaveTextContent('plus de 0');
  expect(saveExpense).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Montant (FCFA)'), { target: { value: '12000' } });
  fireEvent.change(screen.getByLabelText('Description (facultatif)'), {
    target: { value: '  ENEO  ' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  expect(saveExpense).toHaveBeenCalledWith('owner', undefined, {
    date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    category: 'Électricité',
    label: 'ENEO',
    amount: 12000,
  });

  fireEvent.click(screen.getAllByRole('button', { name: 'Supprimer' })[0]);
  expect(removeExpense).not.toHaveBeenCalled();
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Supprimer' }));
  expect(removeExpense).toHaveBeenCalledWith('owner', 'b');
});
