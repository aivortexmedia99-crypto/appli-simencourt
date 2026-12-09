# Appli Simencourt Féminin FC

Appli d'équipe (calendrier, convocations, invitations…) installable sur téléphone.
Hébergement : Cloudflare Pages · Base de données et comptes : Supabase. Coût : 0 €.

## Mise en ligne (une seule fois)

1. **Supabase** : crée un projet `simencourt-app` (région *West EU (Paris)*, offre gratuite).
   - Dans *SQL Editor*, colle et exécute `supabase/migrations/20261209000001_base.sql`, puis `supabase/seed.sql`.
   - *Authentication → Providers* : laisse *Email* activé ; active *Google* (identifiants Google Cloud).
   - *Authentication → URL Configuration* : *Site URL* = l'adresse Cloudflare (ex. `https://simencourt.pages.dev`),
     et ajoute `https://simencourt.pages.dev/**` dans *Redirect URLs*.
   - *Database → Replication* : active le temps réel sur la table `convocations`.
   - Note l'URL du projet et la clé `anon` (*Project Settings → API*).
2. **GitHub** : pousse ce dossier dans un nouveau dépôt.
3. **Cloudflare Pages** : *Create project → Connect to Git*, choisis le dépôt.
   - Build command : `npm run build` · Output : `dist`
   - Variables : `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (valeurs de l'étape 1).
4. **Premier accès coach** : l'exécution de `seed.sql` affiche un code (`lien_coach`). Ouvre
   `https://<ton-site>/rejoindre/<ce code>`, connecte-toi, indique ton nom. Ce lien ne marche qu'une fois. Ensuite, l'accueil te donne les liens d'invitation à partager sur WhatsApp.

## Sur le téléphone
- **Android (Chrome)** : menu ⋮ → *Installer l'application*.
- **iPhone (Safari)** : bouton Partager → *Sur l'écran d'accueil* (indispensable pour les futures notifications).

## Développement
```bash
npm install
cp .env.example .env   # remplir les 2 valeurs
npm run dev            # http://localhost:5173
npm test               # tests de l'interface
npm run test:db        # tests de la base (Postgres local requis)
```

## Aperçu du design avec des données de démo

`npx vite --config vite.demo.config.ts` lance l'appli sur http://localhost:5199 avec un faux Supabase
(`demo/`), sans compte ni réseau. `?role=joueuse` (ou `parent`, `arbitre`) change le rôle affiché.
`python3 demo/shots.py <dossier>` prend des captures mobiles de toutes les pages. Rien de ce dossier n'est utilisé en production.
