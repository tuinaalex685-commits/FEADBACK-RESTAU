# Recherche technique : première passe

Date : 2026-12-28 · Sources : Firecrawl (index développeur), caniuse, page de tarifs Supabase et dépôt GitHub supabase/supabase (FAQ egress du 2026-11-30), registre npm

## 1. PWA hors ligne : ce que permettent vraiment les navigateurs

| Capacité | Chrome / Edge / Samsung (Android) | Safari iOS / iPadOS (y compris PWA installée) | Firefox |
|---|---|---|---|
| Service Worker et cache | Oui | Oui | Oui |
| IndexedDB | Oui | Oui, **mais peut être purgé** si l'app n'est pas ouverte pendant un moment | Oui |
| **Background Sync** | **Oui** | **Non** (caniuse : non pris en charge jusqu'à Safari 27.3) | Non |
| Periodic Background Sync | Partiel | Non | Non |

**Conséquence pour TablePulse** (cela confirme la Partie 5 du brief) :
1. File d'attente dans IndexedDB, **toujours**.
2. Sur Chromium : on déclenche `sync` (Background Sync).
3. **Repli universel** : on rejoue la file à l'ouverture de l'app, à chaque événement `online` et quand l'onglet redevient visible (`visibilitychange`).
4. Le statut « En attente de synchronisation » reste visible et invite à rouvrir l'app (sur iOS, rien n'est envoyé tant que l'app reste fermée).
5. **Clé d'idempotence générée sur l'appareil** pour chaque soumission : le serveur dédoublonne par (token QR, clé). Les points ne sont attribués qu'après validation.
6. Bibliothèques candidates : `@serwist/next` 9.6 (service worker pour Next.js, successeur de next-pwa) et `idb` 8.0.

## 2. Coûts d'hébergement (au 2026-12-28, à revérifier au moment de s'engager)

### Supabase
- **Free (0 $)** : 2 projets actifs, 500 Mo de base de données, 1 Go de stockage, 5 Go d'egress (plus 5 Go en cache), 50 000 utilisateurs actifs par mois. **Mise en pause après 7 jours d'inactivité, pas de sauvegarde.**
- **Pro (25 $/mois)** : 8 Go de disque inclus, 250 Go d'egress, pas de mise en pause, sauvegardes.
- → La **maquette n'a pas besoin de Supabase** (données simulées en local). Pour la vraie production, le plan Pro devient nécessaire : le TRD exige des sauvegardes et une restauration, que le plan Free n'offre pas.

### Vercel
- Le plan **Hobby est réservé à un usage non commercial**. Un SaaS facturé aux restaurants demandera le plan Pro. *Conditions à revérifier au moment du déploiement* ; aucun déploiement n'est prévu maintenant.
- Pour montrer la maquette, un déploiement de démonstration non commercial pourrait se discuter, mais **le brief interdit tout déploiement à ce stade**. La démonstration se fait donc en local.

### Estimation de départ, à valider en Phase 2
Maquette : **0 €**. Pilote avec quelques restaurants : environ 25 $ (Supabase Pro) + environ 20 $ (Vercel Pro), **soit à peu près 45 $ par mois**, plus un nom de domaine. À affiner.

## 3. Multi-tenant (orientation, pas encore une décision)
- Une seule base, une colonne `restaurant_id` sur chaque table métier, et des **politiques RLS** qui s'appuient sur l'appartenance (`memberships`).
- Tests automatisés d'isolation : l'utilisateur du restaurant A ne doit jamais lire ni écrire les données du restaurant B, par l'API, le stockage ou les fonctions RPC. Ces tests font partie des critères d'acceptation.
- Photos : buckets privés et URLs signées pour le contenu non public. Les métadonnées EXIF (y compris la géolocalisation) sont supprimées au téléversement.

## 4. Jetons QR (orientation)
- Jeton aléatoire d'au moins 128 bits (`crypto.getRandomValues`), stocké **haché** en base. L'URL a la forme `/{slug-restaurant}/x/{token}` et ne contient aucun identifiant séquentiel.
- Le jeton est lié au restaurant et à l'expérience. Il expire (durée à fixer) et ne peut donner lieu qu'à **un seul avis**. Le débit est limité par IP et par jeton.
- Contrairement à Rosuii, la page ouverte par le QR **n'affiche aucune donnée de facture** : seulement les noms des plats servis.

## 5. TypeScript 7
`typescript@latest` = 7.1.2, la réécriture native. Elle ne fournit plus `tsserver`, ce qui casse `typescript-language-server`. **À trancher à l'initialisation** : TS 6.0.x (choix sûr) ou TS 7 si Next 16 et l'écosystème le prennent bien en charge. On vérifiera avec Context7 au moment voulu.
