import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth } from './index';

/**
 * @param {string} email
 * @param {string} password
 */
export function signIn(email, password) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export function signOut() {
  return firebaseSignOut(auth);
}

/**
 * @param {(user: import('firebase/auth').User | null) => void} callback
 * @returns {() => void} unsubscribe
 */
export function subscribeToAuth(callback) {
  return onAuthStateChanged(auth, callback);
}
