import { useContext } from 'react';
import { AuthContext } from '../contexts/authContextValue';

/** @returns {import('../contexts/authContextValue').AuthValue} */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
