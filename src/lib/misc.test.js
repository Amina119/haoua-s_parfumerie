import { describe, expect, it } from 'vitest';
import { authErrorMessage } from './authErrors';
import { computeSyncState } from './syncState';

describe('computeSyncState', () => {
  it('is offline whenever the device is offline', () => {
    expect(computeSyncState({ online: false, hasPendingWrites: false })).toBe('offline');
    expect(computeSyncState({ online: false, hasPendingWrites: true })).toBe('offline');
  });

  it('is syncing when online with pending writes', () => {
    expect(computeSyncState({ online: true, hasPendingWrites: true, source: 'server' })).toBe(
      'syncing',
    );
  });

  it('is synced when online without pending writes', () => {
    expect(computeSyncState({ online: true, hasPendingWrites: false, source: 'server' })).toBe(
      'synced',
    );
  });
});

describe('authErrorMessage', () => {
  it('maps wrong credentials to a single French message', () => {
    expect(authErrorMessage({ code: 'auth/invalid-credential' })).toBe(
      'Adresse e-mail ou mot de passe incorrect.',
    );
  });

  it('explains that first login needs internet', () => {
    expect(authErrorMessage({ code: 'auth/network-request-failed' })).toMatch(/internet/);
  });

  it('falls back to a generic French message', () => {
    expect(authErrorMessage(new Error('boom'))).toBe(
      'Une erreur est survenue. Veuillez réessayer.',
    );
    expect(authErrorMessage(undefined)).toBe('Une erreur est survenue. Veuillez réessayer.');
  });
});
