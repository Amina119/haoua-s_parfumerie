import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../firebase', () => ({ db: null }));

const { default: SyncIndicator } = await import('./SyncIndicator');
const { pendingWrites } = await import('../services/syncService');

function setOnline(value) {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => value });
  window.dispatchEvent(new Event(value ? 'online' : 'offline'));
}

describe('SyncIndicator', () => {
  afterEach(() => {
    setOnline(true);
    pendingWrites.clearSnapshot('test');
  });

  it('follows connectivity changes and pending writes', () => {
    setOnline(true);
    render(<SyncIndicator />);
    expect(screen.getByRole('status')).toHaveTextContent('Vérification de la connexion');
    act(() => pendingWrites.reportSnapshot('test', false, false));
    expect(screen.getByRole('status')).toHaveTextContent('En ligne – synchronisé');

    act(() => pendingWrites.reportSnapshot('test', false, true));
    expect(navigator.onLine).toBe(true);
    expect(screen.getByRole('status')).toHaveTextContent('Hors ligne – sera synchronisé');
    act(() => pendingWrites.reportSnapshot('test', false, false));
    act(() => setOnline(false));
    expect(screen.getByRole('status')).toHaveTextContent('Hors ligne – sera synchronisé');

    act(() => setOnline(true));
    expect(screen.getByRole('status')).toHaveTextContent('Vérification de la connexion');
    act(() => pendingWrites.reportSnapshot('test', true, false));
    expect(screen.getByRole('status')).toHaveTextContent('Synchronisation…');

    act(() => pendingWrites.reportSnapshot('test', false, false));
    expect(screen.getByRole('status')).toHaveTextContent('En ligne – synchronisé');
  });
});
