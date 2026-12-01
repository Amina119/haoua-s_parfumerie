import { createContext } from 'react';

/**
 * @typedef {Object} AuthValue
 * @property {import('firebase/auth').User | null} user
 * @property {boolean} initializing true until the cached session has been restored
 * @property {(email: string, password: string) => Promise<unknown>} signIn
 * @property {() => Promise<void>} signOut
 */

/** @type {import('react').Context<AuthValue | null>} */
export const AuthContext = createContext(null);
