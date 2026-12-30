# TablePulse : état actuel du projet

**À lire en premier à chaque reprise de session.**
Dernière mise à jour : 2026-12-30, étape 2 terminée, référencement en place, refonte du design sur `dev`

## Où on en est
- Nouvelle orientation : plateforme multi-restaurants (décisions D-32 à D-40 dans [PRODUCT_DECISIONS.md](PRODUCT_DECISIONS.md)).
- **Étape 1, base : installée en ligne et vérifiée** (lecture publique seule, tables privées fermées). Migrations dans `app/supabase/migrations/`, tests d'intrusion dans `app/tests/unit/base.test.ts`.
- **Étape 2, pages publiques : faite.** Accueil commun `/`, fils `/commentaires`, `/story`, `/repas`, liste `/restaurants` et profils `/r/{slug}` lisent la base par `app/src/donnees/lire.ts`. Les cinq migrations et les trois restaurants d'exemple sont en ligne.
- Équité entre restaurants : `app/src/domain/equite.ts` alterne les restaurants dans les fils, sans aucun classement (D-01).
- L'ancien site d'un seul restaurant vit sous `/salle`. Le parcours QR, le compte et l'équipe s'en servent encore, avec les données du navigateur (`app/src/magasin/`). À retirer quand l'étape 3 les aura reliés à la base.
- Limites connues : pas de cœurs sur les fils communs (aucune opération en base). Les lectures communes se font page par page (`app/src/domain/lots.ts`).

## Design (refonte du 30/12)
- **Sur `dev` seulement : à montrer au fondateur, accord obligatoire avant `main`.**
- Plus aucune 3D (trop lourde sur téléphone). L'ancienne se retrouve dans Git au commit `806d69a`.
- Principe : la photo du restaurant prend tout l'écran, TablePulse s'efface. Bleu nuit = écrin, jaune = bijou. Mêmes couleurs qu'avant.
- Geste signature : le disque jaune au bout des boutons (`action` et `Disque` dans `app/src/features/site/base.tsx`).
- Accueil : `Tables.tsx` (restaurants plein écran), `GrandsRepas.tsx`, paroles, StoryTime, villes. Profil : `Reperes.tsx` (barre des catégories). La photo de la carte devient celle de la page (`ViewTransition`).
- Photos d'ambiance libres dans `app/public/ambiance/`, créditées sur `/credits`.
- Limite : les photos des restaurants d'exemple sont inégales ; les remplacer demande un SQL collé par le fondateur.

## Référencement (moteurs et assistants IA)
- **En ligne sur `main` depuis le 30/12** (34bf489), moteurs prévenus. Search Console validée (garder la balise de vérification dans `app/src/app/layout.tsx`). Reste Bing Webmaster Tools et la demande d'indexation de `/a-propos` (compte du fondateur).
- Pages : fiche d'un repas `/r/{slug}/{repas}`, avis `/r/{slug}/avis?page=N`, ville `/restaurants/{ville}`, présentation `/a-propos`. Titres, adresses officielles et partage : `app/src/site.ts` (`fiche`). Données déclarées (schema.org) : `app/src/domain/structure.ts`. Plan du site et accès des robots : `app/src/app/sitemap.ts`, `robots.ts` (tout ouvert sauf `/x/`).
- **Règle des exemples** : un restaurant `exemple = true` est en `noindex`, absent du plan et sans données déclarées. Un vrai restaurant est ouvert aux moteurs dès sa création. Les pages communes et les villes s'ouvrent quand elles ne montrent plus aucun exemple.
- **Règle des notes** : une note n'est déclarée que si elle est visible sur la page, à partir de 5 avis (`AVIS_MIN`). Ni classement ni étoiles.
- Adresse officielle : variable `SITE_URL`, sinon `tablepulse-three.vercel.app`. À changer le jour où un nom de domaine est choisi.
- Après une mise en ligne sur `main` : `node scripts/prevenir-moteurs.mjs` (option `--essai` pour voir sans envoyer).
- Pas de `llms.txt` : Google dit ne pas s'en servir. Les robots d'entraînement des IA sont acceptés ; choix à revoir dans `robots.ts` si besoin.
- À ajouter à l'étape 4 : type de cuisine, et date de mise à jour du menu.

## Principes de la base
- Toute ligne d'un restaurant porte `restaurant_id` ; les clés composées empêchent de mélanger deux restaurants.
- Coordonnées des clients dans `clients_prives`, lisibles par leur seul propriétaire. Un gérant passe par `consulter_telephone` (vraie visite + accord du client + trace au journal).
- Le QR porte un secret ; la base n'en garde que l'empreinte. Un QR perdu ne se réaffiche donc pas : prévoir « nouveau QR » à l'étape 4.
- Le statut d'abonnement se déduit des dates. Les contenus d'exemple portent `exemple = true` et s'effacent sans toucher aux vrais.
- Une migration appliquée ne se modifie plus : on en ajoute une nouvelle.

## Prochaine tâche exacte
**Étape 3 : comptes et QR reliés à la base.** Création de compte, avis après visite, cœurs, publication Story Time, signalements, contestation, photos ; puis retirer `/salle`. Dans la même migration : **limiter le nombre de repas actifs par restaurant** (déclencheur à l'ajout et au retour au menu), avant d'ouvrir l'écriture aux gérants.

Ensuite : 4 tableau de bord du gérant (menu et prix d'abord) · 5 administration · 6 application installable et finitions · 7 audit de sécurité · 8 pilote.

## Pas encore fait dans la base
Création de compte, publication Story Time, cœurs, signalement privé, contestation, décision de modération TablePulse, mode service, stockage des photos, limite du nombre d'essais. Prévu avec les écrans correspondants.

## Commandes (depuis `app/`)
`npm run dev -- --port 3200` · `npm run check` · `npm run test:e2e` (port 3100)

## Problèmes connus
- `python3` n'existe pas (alias du Store) : utiliser `python`. Redémarrer le serveur de dev après un `npm install`.
- PC souvent presque à court de mémoire : `vitest.config.mts` limite la compilation et le nombre de tâches.
- `npm audit` : aucune alerte depuis le retrait des outils 3D.
- Dépôt distant **public** : ne rien y mettre de personnel. Un push sur `main` met en ligne : jamais sans accord.
- Next 16 : lire `app/node_modules/next/dist/docs/` avant d'utiliser une API Next.

## Tests exécutés (30/12)
Vitest 68/68 · types, lint et build OK · Playwright, suite complète : ordinateur 50/50 (1 sauté, menu du téléphone), Android 51/51 ; iPhone : pages communes et référencement 28/28, parcours `/salle`, compte, équipe et QR non relancés. Les tests navigateur utilisent une base jetable (`tests/e2e/base-locale.mjs`).
