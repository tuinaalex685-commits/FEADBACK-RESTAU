# TablePulse : état actuel du projet

**À lire en premier à chaque reprise de session.**
Dernière mise à jour : 2026-12-30, étape 2 en cours (pages publiques)

## Où on en est
- Nouvelle orientation : plateforme multi-restaurants (décisions D-32 à D-40 dans [PRODUCT_DECISIONS.md](PRODUCT_DECISIONS.md)).
- **Étape 1, base : installée en ligne et vérifiée** (lecture publique seule, tables privées fermées). Migrations dans `app/supabase/migrations/`, tests d'intrusion dans `app/tests/unit/base.test.ts`.
- **Étape 2, faite en partie** : `/restaurants` et `/r/{slug}` (menu et prix en premier) lisent la base par `app/src/donnees/lire.ts`. Exemples : `app/supabase/exemples.sql`.
- **PAS ENCORE installés en ligne** : les migrations `20261230120300_appreciations` et `20261230120400_valeurs_sures`, et les exemples. Sans eux, la liste est vide et les profils n'existent pas.
- L'accueil, Commentaires, Story, Repas, QR, compte et équipe lisent toujours les données du navigateur (`app/src/magasin/`).

## Principes de la base
- Toute ligne d'un restaurant porte `restaurant_id` ; les clés composées empêchent de mélanger deux restaurants.
- Coordonnées des clients dans `clients_prives`, lisibles par leur seul propriétaire. Un gérant passe par `consulter_telephone` (vraie visite + accord du client + trace au journal).
- Le QR porte un secret ; la base n'en garde que l'empreinte. Un QR perdu ne se réaffiche donc pas : prévoir « nouveau QR » à l'étape 4.
- Le statut d'abonnement se déduit des dates. Les contenus d'exemple portent `exemple = true` et s'effacent sans toucher aux vrais.
- Une migration appliquée ne se modifie plus : on en ajoute une nouvelle.

## Prochaine tâche exacte
1. Installer en ligne la migration des appréciations et les exemples (fichier collé par le fondateur dans SQL Editor), puis vérifier par l'API publique.
2. **Finir l'étape 2** : accueil commun de la plateforme, puis fils Commentaires, Story Time et Repas de tous les restaurants, reliés à la base ; « Restaurants » dans la navigation.

Ensuite : 3 comptes et QR · 4 tableau de bord du gérant (menu et prix d'abord) · 5 administration · 6 application installable et finitions · 7 audit de sécurité · 8 pilote.

## Pas encore fait dans la base
Création de compte, publication Story Time, cœurs, signalement privé, contestation, décision de modération TablePulse, mode service, stockage des photos, limite du nombre d'essais. Prévu avec les écrans correspondants.

## Commandes (depuis `app/`)
`npm run dev -- --port 3200` · `npm run check` · `npm run test:e2e` (port 3100)

## Problèmes connus
- `python3` n'existe pas (alias du Store) : utiliser `python`. Redémarrer le serveur de dev après un `npm install`.
- PC souvent presque à court de mémoire : `vitest.config.mts` limite la compilation et le nombre de tâches.
- `npm audit` : 4 alertes modérées venant de `@gltf-transform/cli`, outil de fabrication des modèles 3D, absent du site. À revoir à l'étape 7.
- Dépôt distant **public** : ne rien y mettre de personnel. Un push sur `main` met en ligne : jamais sans accord.
- Next 16 : lire `app/node_modules/next/dist/docs/` avant d'utiliser une API Next.

## Tests exécutés (30/12)
Vitest 55/55 · types et lint OK · Playwright : plateforme 14/14 (ordinateur et Android), anciens parcours 22 OK et 1 ignoré (ordinateur). iPhone non relancé. Les tests navigateur utilisent une base jetable (`tests/e2e/base-locale.mjs`).
