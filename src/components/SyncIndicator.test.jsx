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
    expect(screen.getByRole('status')).toHaveTextContent('En ligne – synchronisé');

    act(() => setOnline(false));
    expect(screen.getByRole('status')).toHaveTextContent('Hors ligne – sera synchronisé');

    act(() => {
      setOnline(true);
      pendingWrites.reportSnapshot('test', true);
    });
    expect(screen.getByRole('status')).toHaveTextContent('Synchronisation…');

    act(() => pendingWrites.reportSnapshot('test', false));
    expect(screen.getByRole('status')).toHaveTextContent('En ligne – synchronisé');
  });
});
