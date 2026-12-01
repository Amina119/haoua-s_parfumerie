const env = import.meta.env;

/** Firebase web config read from VITE_FIREBASE_* environment variables. */
export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

const REQUIRED_KEYS = ['apiKey', 'authDomain', 'projectId', 'appId'];

/** Names of required env vars that are missing. */
export const missingFirebaseEnv = REQUIRED_KEYS.filter((k) => !firebaseConfig[k]).map(
  (k) => `VITE_FIREBASE_${k.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()}`,
);

export const isFirebaseConfigured = missingFirebaseEnv.length === 0;
