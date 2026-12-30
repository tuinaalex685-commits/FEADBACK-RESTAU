# TablePulse : état actuel du projet

**À lire en premier à chaque reprise de session.**
Dernière mise à jour : 2026-12-30, étape 1 de la plateforme multi-restaurants

## Où on en est
- Nouvelle orientation : plateforme multi-restaurants (décisions D-32 à D-40 dans [PRODUCT_DECISIONS.md](PRODUCT_DECISIONS.md)).
- **Étape 1, socle des données : écrite et testée en local, PAS ENCORE installée en ligne.** Migrations dans `app/supabase/migrations/` (tables, règles d'accès, opérations). Tests d'intrusion : `app/tests/unit/base.test.ts`, sur un PostgreSQL embarqué (PGlite).
- Le site visible fonctionne toujours avec les données du navigateur (`app/src/magasin/`). Aucun écran n'est encore relié à la base.

## Principes de la base
- Toute ligne d'un restaurant porte `restaurant_id` ; les clés composées empêchent de mélanger deux restaurants.
- Coordonnées des clients dans `clients_prives`, lisibles par leur seul propriétaire. Un gérant passe par `consulter_telephone` (vraie visite + accord du client + trace au journal).
- Le QR porte un secret ; la base n'en garde que l'empreinte. Un QR perdu ne se réaffiche donc pas : prévoir « nouveau QR » à l'étape 4.
- Le statut d'abonnement se déduit des dates. Les contenus d'exemple portent `exemple = true` et s'effacent sans toucher aux vrais.
- Une migration appliquée ne se modifie plus : on en ajoute une nouvelle.

## Prochaine tâche exacte
1. Créer le projet Supabase gratuit `tablepulse` (région eu-west-3) dès qu'une place est libre, appliquer les migrations, relire les alertes de sécurité.
2. Remplir trois restaurants d'exemple, avec des photos de plats différentes et des commentaires non répétés d'un restaurant à l'autre.
3. **Étape 2** : accueil commun, Commentaires, Story Time, Repas, Restaurants, profils `/r/{slug}` avec le menu et les prix en premier.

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
Vitest 52/52 · types OK · lint OK sur les fichiers modifiés. Playwright non relancé (aucun écran modifié).
