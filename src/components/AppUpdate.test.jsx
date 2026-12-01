import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useRegisterSW } from 'virtual:pwa-register/react';
import AppUpdate from './AppUpdate';

vi.mock('virtual:pwa-register/react', () => ({ useRegisterSW: vi.fn() }));
vi.mock('../services/syncService', () => ({
  pendingWrites: { subscribe: () => () => {}, hasPendingWrites: () => false },
}));

it('allows retrying a failed manual check and keeps the button after success', async () => {
  const registration = {
    update: vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined),
  };
  let registered;
  useRegisterSW.mockImplementation(({ onRegisteredSW }) => {
    registered = onRegisteredSW;
    return { needRefresh: [false], offlineReady: [false, vi.fn()] };
  });
  render(<AppUpdate />);
  act(() => registered('/sw.js', registration));
  const check = () =>
    fireEvent.click(screen.getByRole('button', { name: 'Vérifier les mises à jour' }));
  check();
  await screen.findByText(/Impossible de vérifier/);
  check();
  await screen.findByText('Votre application est à jour.');
  expect(screen.queryByText(/Impossible de vérifier/)).toBeNull();
  expect(registration.update).toHaveBeenCalledTimes(2);
});
