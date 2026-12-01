# Haoua's Parfumerie

Application web hors ligne (PWA) de gestion des ventes pour une boutique de parfums, huiles et
savons à Yaoundé. Elle s'installe sur l'ordinateur portable de la propriétaire comme un programme
de bureau et fonctionne sans internet ; les données se synchronisent automatiquement avec Firebase
dès que la connexion revient.

> Status: **Phase 1** (setup, authentication, layout, sync indicator). Categories, products,
> daily sales, reports and PWA installation arrive in later phases.

## Tech stack

React 18 + Vite · Tailwind CSS 4 · React Router 6 · Firebase Auth (local persistence) · Cloud
Firestore (persistent multi-tab offline cache) · Vitest + React Testing Library · ESLint + Prettier.

## Architecture

```
src/
  firebase/   init (app, auth, Firestore offline cache), auth helpers
  lib/        pure business logic: dates (Africa/Douala), FCFA formatting, sync state, auth errors
  services/   the only layer that talks to Firestore (sync tracking for now)
  hooks/      React hooks (useSyncStatus)
  contexts/   AuthContext
  components/ reusable UI (Button, Modal, EmptyState, Layout, SyncIndicator…)
  pages/      screens (Login, placeholders for upcoming screens)
```

- **Business dates** are `YYYY-MM-DD` strings computed in `Africa/Douala` (UTC+1, no DST), never
  from the device's UTC date.
- **Money** is integer FCFA, displayed as `12 500 FCFA`.

## Offline & sync

- Firestore uses `persistentLocalCache` (IndexedDB): reads are served from the cache and writes are
  queued locally while offline, then sent automatically when connectivity returns.
- Auth uses `browserLocalPersistence`: after one online login, reopening the app offline restores
  the session.
- Sidebar indicator: **En ligne – synchronisé** (green), **Synchronisation…** (writes awaiting
  server acknowledgement), **Hors ligne – sera synchronisé** (orange). It combines
  `navigator.onLine` events, write promises from the service layer, writes queued by a previous
  session (`waitForPendingWrites`) and listeners' `metadata.hasPendingWrites`.

## Setup

1. In the [Firebase console](https://console.firebase.google.com/) project `haoua-s-parfumerie`:
   - Authentication → Sign-in method → enable **Email/Password**.
   - Authentication → Users → **Add user** for the owner (there is no sign-up screen).
   - Firestore Database → create the database (production mode).
   - Project settings → Your apps → add a **Web app** and copy its config.
2. `copy .env.example .env.local` and fill in the `VITE_FIREBASE_*` values.
3. `npm install`
4. `npm run dev` → http://localhost:5173

| Script               | Purpose                     |
| -------------------- | --------------------------- |
| `npm run dev`        | Development server          |
| `npm test`           | Unit/component tests (once) |
| `npm run test:watch` | Tests in watch mode         |
| `npm run lint`       | ESLint                      |
| `npm run format`     | Prettier (write)            |
| `npm run build`      | Production build to `dist/` |

## Known limitations

- The first login on a device requires internet.
- Logging out while offline prevents logging back in until internet returns (the app warns before
  logging out).
- `navigator.onLine` only reports whether a network is present, not whether Firebase is reachable.
