import { useEffect, useMemo, useState } from 'react';
import { signIn, signOut, subscribeToAuth } from '../firebase/auth';
import { AuthContext } from './authContextValue';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(/** @type {import('firebase/auth').User | null} */ (null));
  const [initializing, setInitializing] = useState(true);

  useEffect(
    () =>
      subscribeToAuth((nextUser) => {
        setUser(nextUser);
        setInitializing(false);
      }),
    [],
  );

  const value = useMemo(() => ({ user, initializing, signIn, signOut }), [user, initializing]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
