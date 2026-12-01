import { render, screen, fireEvent, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Counter, Totals } from './ShopUI';

it('blocks decrement at zero and sends individual steps', () => {
  const change = vi.fn();
  const { rerender } = render(<Counter label="Unités" value={0} onChange={change} />);
  expect(screen.getByRole('button', { name: /Diminuer/ })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: /Augmenter/ }));
  rerender(<Counter label="Unités" value={1} onChange={change} />);
  fireEvent.click(screen.getByRole('button', { name: /Diminuer/ }));
  expect(change.mock.calls).toEqual([[1], [-1]]);
});
it('distinguishes items, revenue and a negative daily profit', () => {
  render(<Totals daily totals={{ items: 3, amount: 1000, profit: -200 }} />);
  const footer = within(screen.getByLabelText('Totaux du jour'));
  expect(footer.getByText('3')).toBeVisible();
  expect(footer.getByText('1 000 FCFA')).toBeVisible();
  expect(footer.getByText('-200 FCFA')).toBeVisible();
});
