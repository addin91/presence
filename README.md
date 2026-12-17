# Présences taekwondo

PWA React (Vite) + Supabase. Déploiement : Vercel.

## 1. Base de données (Supabase)
1. Créer un projet Supabase **en région UE** (Paris ou Francfort).
2. SQL Editor → coller et exécuter `supabase/schema.sql`.
3. Authentication → Providers → Email : **désactiver « Allow new users to sign up »** (comptes sur invitation uniquement).
4. Authentication → Users → *Add user* pour chaque entraîneur (e-mail + mot de passe).
5. Valider les comptes dans le SQL Editor :
   `update public.profiles set approved = true, role = 'admin' where id = '<uuid>';`
   (`role = 'coach'` pour les autres entraîneurs.)

## 2. Vercel
1. Pousser ce dossier sur un dépôt Git et l'importer dans Vercel (preset Vite détecté automatiquement).
2. Variables d'environnement : `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (Settings → API de Supabase, clé *anon*).
3. Déployer. Sur téléphone : « Ajouter à l'écran d'accueil ».

## 3. En local
```
cp .env.example .env   # puis renseigner les 2 variables
npm install
npm run dev
```

## 4. À faire avant la mise en production
- Compléter les `[À COMPLÉTER]` dans `src/pages/Legal.jsx` (éditeur, contact, région Supabase).
- Faire valider la base légale et le texte RGPD par le club ; informer les parents.
- iOS : ajouter des icônes PNG (180×180 pour `apple-touch-icon`, 192 et 512 pour le manifeste) dans `public/`.
- Activer les sauvegardes Supabase si votre offre le permet.

## 5. Fin de saison (suppression définitive)
Dans le SQL Editor : `select public.purge_season();`
Supprime athlètes, présences et remarques ; conserve groupes et séances.
(Option : programmer la purge avec pg_cron, voir `schema.sql`.)

## Notes techniques
- Seule la séance du jour (fuseau Europe/Paris) est modifiable, **imposé côté base** par un trigger. Pour tolérer une synchro après minuit suite à un pointage hors ligne, mettre `grace := 1` dans `enforce_today()`.
- Mode hors ligne : lecture depuis le cache local et écritures mises en file puis rejouées au retour du réseau.
- Pas de temps réel entre entraîneurs : les données se rafraîchissent à l'ouverture, au retour du réseau et au retour sur l'onglet.
- Pas de suppression physique d'athlète ou de séance : `active = false`, jusqu'à la purge de fin de saison.
