# Haoua's Parfumerie

Application web hors ligne (PWA) de gestion des ventes pour une boutique de parfums, huiles et
savons à Yaoundé. Elle s'installe sur l'ordinateur portable de la propriétaire comme un programme
de bureau et fonctionne sans internet ; les données se synchronisent automatiquement avec Firebase
dès que la connexion revient.

> Version de production installable en application Windows depuis Chrome ou Edge, sans installer Node.js ni Firebase CLI sur l’ordinateur de la boutique.

## Utilisation

1. **Catégories** : créez une catégorie. Une catégorie contenant des produits actifs ne peut pas être supprimée.
2. **Produits** : saisissez les prix en FCFA et, éventuellement, la quantité et le prix du lot. Archiver retire un produit du catalogue actif sans effacer ses ventes.
   Une photo facultative (JPG, PNG ou WebP, 10 Mo maximum) peut être ajoutée, remplacée ou retirée via **Modifier**. La vignette est réduite sur l’appareil, visible dans le catalogue et les ventes, et synchronisée avec le produit même après une saisie hors ligne. Le fichier original n’est pas envoyé.
   **Exporter le catalogue (Excel)** télécharge une sauvegarde des produits, du stock et des catégories. Sa feuille « Produits » peut être réimportée (les photos ne sont pas incluses).
3. **Ventes du jour** : choisissez la date, puis utilisez les compteurs d’unités et de lots. Le pied de page inclut tous les produits, même quand la recherche filtre la liste.
4. **Dépenses** : enregistrez le loyer, le transport, l’électricité… (montant entier en FCFA, type et description facultative). La page affiche le total du mois par type. N’y mettez pas l’achat de marchandises, déjà compté via le prix d’achat des produits.
5. **Rapports** : choisissez une période et exportez les résultats Excel (onglets Résumé, Détail et Dépenses). Les totaux affichent le bénéfice brut, les dépenses de la période et le **bénéfice net**. Un rapport hors ligne ne couvre que les données présentes dans le cache du navigateur.

Le stock est compté en **unités**. À la création (ou à la première modification d’un ancien produit), indiquez le nombre réellement disponible, sans soustraire à nouveau les ventes passées. Ensuite, le champ « Réapprovisionnement » ajoute les unités reçues. Pour une casse, une perte, un don ou après un inventaire, utilisez **Corriger le stock** : le motif est enregistré, les ventes ne changent pas, et les corrections de la période apparaissent dans **Rapports** et dans l’export Excel (onglet « Corrections de stock »). Chaque produit a un seuil d’alerte (3 unités par défaut, 0 pour désactiver) : au-dessous ou à ce niveau, il est marqué « Stock faible », et la case « Stock faible ou épuisé uniquement » de **Produits** affiche la liste à réapprovisionner. Une vente retire une unité ou le nombre d’unités du lot ; annuler une vente les remet en stock. La vente et le stock sont synchronisés ensemble. Si deux appareils hors ligne vendent les dernières unités, le serveur refuse la modification excédentaire à la reconnexion.

**Rapports** affiche ensemble le chiffre d’affaires de la semaine (depuis lundi) et du mois (depuis le 1er), en heure de Douala. Sélectionnez « Par semaine » ou « Par mois » puis « précédente » ou « précédent » pour consulter et exporter les périodes clôturées.

Les collections `categories`, `products`, `sales`, `expenses` et `adjustments` sont isolées sous `users/{uid}`. Un lot atomique met à jour le produit et le compteur de sa catégorie. Les ventes (`{date}_{productId}`) conservent leurs prix et libellés historiques ; les changements de quantités utilisent des incréments Firestore. Un conflit refusé par le serveur est signalé, et Firestore annule la modification locale.

## Tech stack

React 18 + Vite · Tailwind CSS 4 · React Router 6 · Firebase Auth (local persistence) · Cloud
Firestore (persistent multi-tab offline cache) · Recharts · SheetJS · Vitest + React Testing Library · ESLint + Prettier.

## Architecture

```
src/
  firebase/   init (app, auth, Firestore offline cache), auth helpers
  lib/        pure business logic: dates (Africa/Douala), FCFA formatting, sync state, auth errors
  services/   Firestore subscriptions, catalog batches, sales increments and sync tracking
  hooks/      account-scoped catalog, sales, report and sync hooks
  contexts/   AuthContext
  components/ reusable UI (Button, Modal, EmptyState, Layout, SyncIndicator…)
  pages/      login, catalog, sales and reports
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

Review and deploy the owner-scoped rules with `firebase deploy --only firestore:rules` before using the live database. No custom composite index is needed for the date range query. To verify the catalog-to-sale flow against a disposable database (Firebase CLI and Java required), run `firebase emulators:exec --only firestore --project demo-parfumerie "npm test"`.

| Script               | Purpose                     |
| -------------------- | --------------------------- |
| `npm run dev`        | Development server          |
| `npm test`           | Unit/component tests (once) |
| `npm run test:watch` | Tests in watch mode         |
| `npm run lint`       | ESLint                      |
| `npm run format`     | Prettier (write)            |
| `npm run build`      | Production build to `dist/` |

## Importer des produits depuis Excel

Dans **Produits → Importer depuis Excel**, téléchargez le [modèle Excel](./public/modele-produits.xlsx). Remplissez l’onglet **Produits** ; les exemples de l’onglet **Instructions** ne sont jamais importés. Utilisez des catégories existantes, un stock en unités et des prix entiers en FCFA, sans formule. Pour un produit sans lot, laissez les deux dernières cases vides.

Choisissez votre fichier `.xlsx` (500 lignes de données, 2 Mo maximum), vérifiez l’aperçu puis confirmez. Toute erreur de validation bloque le fichier entier. Un produit actif du même nom dans la même catégorie n’est jamais écrasé. Chaque produit et le compteur de sa catégorie sont enregistrés ensemble ; hors ligne, ils attendent la synchronisation. Si le serveur refuse certaines lignes, seules ces lignes sont à reprendre.

## Firebase Hosting

Hosting is already configured for the Vite output and React Router; do not rerun `firebase init hosting`.
Run `npm run build`. If it succeeds, publish with `firebase deploy --only hosting --project haoua-s-parfumerie`.
Open the Hosting URL printed by the CLI and refresh `/produits` to check direct navigation.

## Installation sur l’ordinateur de la boutique

1. Après publication, ouvrez https://haoua-s-parfumerie.web.app sur **son ordinateur**, dans Chrome ou Edge, en ligne et hors navigation privée. Connectez la propriétaire et attendez « Application prête à être ouverte hors ligne ».
2. Cliquez sur l’icône d’installation dans la barre d’adresse, ou choisissez **Installer Haoua’s Parfumerie** dans le menu des applications du navigateur. Acceptez l’installation et épinglez l’application à la barre des tâches depuis le menu Démarrer.
3. Ouvrez le catalogue et les périodes de rapport nécessaires pendant que l’ordinateur est connecté. Attendez la synchronisation, fermez l’application, coupez le Wi-Fi et relancez-la depuis Démarrer : sa fenêtre doit s’ouvrir sans barre d’adresse et afficher les produits déjà chargés.
4. À la prochaine vente réelle hors ligne, vérifiez le total, puis réactivez le Wi-Fi et attendez « En ligne – synchronisé ». Ne supprimez pas les données du navigateur, surtout si des ventes attendent la synchronisation.

Les nouveaux déploiements sont détectés en ligne à l’ouverture, au retour dans la fenêtre et périodiquement. L’application propose **Mettre à jour** sans recharger automatiquement une saisie en cours.
Pour lancer la recherche vous-même, cliquez sur **Vérifier les mises à jour** en haut de l’application. Si une version est disponible, terminez votre saisie, puis cliquez sur **Mettre à jour**.

## Known limitations

- The first login on a device requires internet.
- Logging out while offline prevents logging back in until internet returns (the app warns before
  logging out).
- « En ligne – synchronisé » requires a server-backed Firestore snapshot and no pending writes, not just a network connection. Cached snapshots show « Hors ligne – sera synchronisé »; before a snapshot arrives, the indicator shows « Vérification de la connexion… ». Firestore may take a moment to detect a lost connection.
