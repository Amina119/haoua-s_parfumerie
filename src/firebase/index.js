import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, initializeAuth } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { firebaseConfig, isFirebaseConfigured } from './config';

/**
 * Single Firebase initialisation point. When the env config is missing these are
 * null and the app renders a configuration error screen instead of crashing.
 */
export const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;

/** Auth with local persistence so the session survives offline restarts. */
export const auth = app ? initializeAuth(app, { persistence: browserLocalPersistence }) : null;

/** Firestore with a persistent IndexedDB cache shared across tabs. */
export const db = app
  ? initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    })
  : null;
