# TablePulse : état actuel du projet

**À lire en premier à chaque reprise de session.**
Dernière mise à jour : 2026-12-31, étape 5 (tableau de bord de TablePulse) construite sur `dev`

## Où on en est
- Nouvelle orientation : plateforme multi-restaurants (décisions D-32 à D-54 dans [PRODUCT_DECISIONS.md](PRODUCT_DECISIONS.md)).
- **Étape 1, base : installée en ligne et vérifiée** (lecture publique seule, tables privées fermées). Migrations dans `app/supabase/migrations/`, tests d'intrusion dans `app/tests/unit/base.test.ts`.
- **Étape 2, pages publiques : faite.** Accueil commun `/`, fils `/commentaires`, `/story`, `/repas`, liste `/restaurants` et profils `/r/{slug}` lisent la base par `app/src/donnees/lire.ts`. Les cinq migrations et les trois restaurants d'exemple sont en ligne.
- Équité entre restaurants : rotation dans la base (`restaurants_a_tour_de_role`, `repas_a_tour_de_role`), alternance dans les fils (`app/src/domain/equite.ts`), sans aucun classement (D-01, D-44).
- **Montée en charge** : migration `20261230130000_echelle.sql`. Recherche, tri et rotation se font dans la base par fonctions ; les listes vivent dans l'adresse (`?q=&ville=&tri=&n=`, `features/plateforme/fil.ts`) ; `/api/repas` et `/api/restaurants` servent le guide et le choix d'un restaurant. Installée en ligne le 30/12.
- L'ancien site d'un seul restaurant vit sous `/salle`. Le parcours QR, le compte et l'équipe s'en servent encore, avec les données du navigateur (`app/src/magasin/`). À retirer quand l'étape 3 les aura reliés à la base.
- Limites connues : pas de cœurs sur les fils communs (aucune opération en base). Le plan du site s’arrête à 45 000 lignes par table : il l’écrit dans les journaux, il faudra alors le découper.

- **Étape 3 (tickets, avis, comptes, points) et étape 4 (espace restaurant `/mon-restaurant`, premier écran visiteur ou client) : en ligne**, validées par le fondateur.
- **Étape 5, tableau de bord `/administration`** : migration `20261231120000_administration.sql`, écrans dans `app/src/features/administration/`. Accueil (à faire, chiffres par période et par ville), restaurants (activer, prolonger, paiement, suspendre, note), contenus signalés, argent. Le SQL doit être collé AVANT de mettre ces écrans en ligne.
- Toute action d'administration refait les pages publiques par `revalidatePath("/(plateforme)", "layout")` : le nom du groupe fait partie de l'étiquette, sans lui rien n'est refait. Pas de préparation d'avance (`prefetch={false}`) vers une page qu'on peut suspendre.
- `base-locale.mjs` contient un signalement par appareil : le test des signalements demande une base neuve.
- Laissés de côté par le fondateur : mot de passe oublié, photo en plein écran.

## Design (refonte du 30/12)
- **En ligne sur `main` depuis le 30/12** (dbc6b45), à la demande du fondateur.
- Plus aucune 3D (trop lourde sur téléphone). L'ancienne se retrouve dans Git au commit `806d69a`.
- Aplats francs jaune, bleu, orange, nuit et blanc. Geste signature : le disque au bout des boutons (`action` et `Disque` dans `app/src/features/site/base.tsx`).
- Accueil : `Vitrine.tsx`, `Guide.tsx` (« Deux questions »), restaurants, Story Time, avis. Un plat sans photo s'affiche en liste écrite, jamais en case vide (`GrilleRepas.tsx`).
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
**Étape 3 : comptes et QR reliés à la base.** Création de compte, avis après visite, cœurs, publication Story Time, signalements, contestation, photos ; puis retirer `/salle`. Règles : D-47 à D-52.

À faire dans la même migration, **avant d'ouvrir l'écriture aux gérants** : longueurs bornées pour la ville, le quartier et l'adresse ; liste officielle des villes (le nom affiché ne dépend plus d'un gérant) ; vocabulaire de recherche limité aux menus visibles ; limites de D-45 vérifiées une écriture à la fois par restaurant.

Ensuite : 4 tableau de bord du gérant (menu et prix d'abord) · 5 administration · 6 application installable et finitions · 7 audit de sécurité · 8 pilote.

## Pas encore fait dans la base
Création de compte, publication Story Time, cœurs, signalement privé, contestation, décision de modération TablePulse, mode service, stockage des photos, limite du nombre d'essais. Prévu avec les écrans correspondants.

## Commandes (depuis `app/`)
`npm run dev -- --port 3200` · `npm run check` · `npm run test:e2e` (port 3100)

## Problèmes connus
- `python3` n'existe pas (alias du Store) : utiliser `python`. Redémarrer le serveur de dev après un `npm install`.
- L'API de lecture refuse un filtre sur une relation (`plats.retire_le`) quand les lignes viennent d'une fonction : lire en deux temps (`restaurantsPar`). La base de test refuse maintenant la même chose.
- Avant et après toute mise en ligne : `node scripts/controler-site.mjs <adresse>`, avec la vraie base.
- PC souvent presque à court de mémoire : `vitest.config.mts` limite la compilation et le nombre de tâches.
- `npm audit` : aucune alerte depuis le retrait des outils 3D.
- Dépôt distant **public** : ne rien y mettre de personnel. Un push sur `main` met en ligne : jamais sans accord.
- Next 16 : lire `app/node_modules/next/dist/docs/` avant d'utiliser une API Next.

## Tests exécutés (30/12)
Vitest 85/85, dont la base sous attaque · types, lint et build OK · Playwright, suite complète : iPhone 59/59, Android 59/59, ordinateur 58/58 (1 sauté, menu du téléphone). `npm audit` : aucune alerte.
Mesures (`node mesures/lectures.mjs`, 5 000 restaurants, 60 000 plats, 60 000 avis) : lectures courantes de 1 à 35 ms, recherche de 5 à 85 ms, résumé des villes 150 ms (gardé 5 minutes). Avant : jusqu'à 2 800 ms et 44 Mo pour la page Repas.
