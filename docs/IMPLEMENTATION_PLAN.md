# TablePulse : plan d'implémentation de la maquette fonctionnelle

Statut : 🟡 **BROUILLON EN ATTENTE DE VALIDATION DU FONDATEUR**. Aucun lot ne démarre avant son accord (D-16).
Version : v0.1 du 2026-12-28

---

## 1. Architecture proposée pour la maquette

| Couche | Choix proposé | Justification | Statut |
|---|---|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript 6.0.x | Rendu serveur pour le SEO du site public, une seule base de code pour les 3 espaces, stack déjà maîtrisée sur vos autres projets | Proposition |
| Style | Tailwind CSS 4 + design tokens en variables CSS | Thème différent pour chaque restaurant sans code dupliqué | Proposition |
| Animations | `motion` 15, utilisé avec parcimonie, avec respect de `prefers-reduced-motion` | Micro-interactions demandées en 8.3 | Proposition |
| Graphiques | `recharts` 3, appliqué selon le skill `dataviz` | Graphiques lisibles et accessibles dans le tableau de bord | Proposition |
| Validation | `zod` 4 | Les mêmes schémas serviront aux formulaires et, plus tard, à l'API | Proposition |
| Données | **Données simulées** (fichiers TypeScript) derrière une interface `DataSource`, interactions conservées en `localStorage` et bouton « Réinitialiser la démo » | D-P2 : brancher Supabase plus tard sans toucher aux écrans | Proposition |
| PWA | `@serwist/next` 9.6 + `idb` 8 | Hors ligne réel sur le parcours d'avis (D-P5) | Proposition |
| Tests | Vitest 5 (logique métier) + Playwright 1.66 (parcours de bout en bout, responsive, axe-core pour l'accessibilité) | Critère 8.5 n°8 | Proposition |
| Hébergement | **Aucun** : démonstration en local (`npm run dev` / `npm start`) | Le brief interdit tout déploiement | Décidé (brief) |
| Base / authentification réelles | **Pas dans la maquette**. Connexion simulée, avec des comptes de démonstration à choisir | D-16, D-14 | Décidé (brief) |

### Arborescence technique prévue

```
TablePulse/
├─ CLAUDE.md
├─ docs/  (PRD, TRD, décisions, plan, contexte, risques, DESIGN.md)
├─ research/
└─ app/                          ← projet Next.js (lot 0)
   ├─ src/app/
   │  ├─ (demo)/page.tsx                ← accueil de démo : choix de l'espace et du rôle
   │  ├─ r/[slug]/                       ← ESPACE 1 : site public
   │  │  ├─ page.tsx · menu/ · menu/[dish]/ · avis/ · story/ · infos/
   │  │  └─ x/[token]/                   ← parcours de retour d'expérience (QR)
   │  ├─ compte/                         ← ESPACE 2 : client
   │  │  ├─ connexion/ · page.tsx (profil) · visites/ · points/ · recompenses/
   │  └─ dashboard/[slug]/               ← ESPACE 3 : restaurant
   │     ├─ page.tsx (vue générale) · statistiques/ · plats/ · menu/ · qr/
   │     ├─ avis/ · avis/[id]/ · reclamations/ · clients/ · clients/[id]/
   │     └─ fidelite/ · recompenses/ · story/ · parametres/
   ├─ src/domain/        ← types métier et règles pures (calcul des notes, des points, des indicateurs)
   ├─ src/data/          ← interface DataSource + adaptateur de démo + données fictives
   ├─ src/ui/            ← design system (composants)
   ├─ src/features/      ← composants propres à chaque écran
   ├─ src/offline/       ← file IndexedDB et synchronisation
   └─ tests/  (unit/, e2e/)
```

Règle d'architecture : **les écrans n'importent jamais directement les données fictives**. Ils passent toujours par `DataSource`, et chaque appel prend le `restaurantSlug` en paramètre. Cela prépare l'isolation multi-tenant.

### Ajustements validés le 28/12 (D-25 à D-31)
- `/` devient la **vitrine TablePulse pour les restaurateurs** (avec un accès au restaurant de démo), et non plus un choix d'espace technique (D-31).
- Site public : onglets en pastilles collées en haut, barre basse réservée aux actions (WhatsApp, Itinéraire, Mon espace), note vérifiée sur chaque plat du menu (D-27).
- Story Time : galerie à deux sources, photos d'avis et photos seules d'une visite vérifiée, badge « Visite vérifiée » et modération (D-28).
- Parcours QR isolé en 5 étapes. Le compte est demandé **à la fin**, au moment de publier, par téléphone avec un code simulé (D-29, D-30). Le QR peut être montré à l'écran ou imprimé (D-25), et il est valable 5 h (D-26).
- **Lot 1b, socle de mouvement** (inséré après le lot 1) : animations au défilement en CSS natif, transitions entre pages avec `<ViewTransition>` (React 19.3), ticket en 3D CSS qu'on retourne, carrousel 3D des plats, photos réelles sous licence libre (`public/demo/plats/CREDITS.md`). Pas de WebGL.

## 2. Lots de travail (ordonnés, petits, vérifiables)

Chaque lot suit le cycle de la Partie 10, se termine par un commit Git et une mise à jour de CONTEXT.md, puis une **démonstration au fondateur**.

### Lot 0 : initialisation technique (environ 1 session)
- Créer le projet Next.js dans `app/` (TS 6.0.x, ESLint, Tailwind 4), installer Vitest et Playwright (navigateurs Chromium et WebKit), écrire les scripts `test`, `test:e2e` et `lint`.
- Ajouter les hooks natifs de garde-fou du projet (D-P10).
- Mettre en place `npm audit` comme contrôle de base.
- **Acceptation** : `npm run build`, `lint` et `test` passent. Un test Playwright « la page d'accueil s'ouvre » réussit sur mobile et sur desktop.

### Lot 1 : direction artistique et design system (environ 2 sessions)
- Rédiger `docs/DESIGN.md` : identité de TablePulse pour le tableau de bord et l'espace client, et **thème par restaurant** pour les sites publics (couleurs, typographie, ambiance).
- Définir les tokens (couleurs, espacements, rayons, ombres, échelle typographique) et choisir les polices, auto-hébergées et légères.
- Créer les composants : boutons, champs, notation par étoiles accessible au clavier, cartes, badges, onglets, tiroirs, toasts, squelettes de chargement, états vides, état d'erreur, bannière « DONNÉES DE DÉMONSTRATION ».
- Skills mobilisés : `frontend-design`, `frontend-senior`, `anti-vibecode`, `impeccable`.
- **Acceptation** : une page `/_styleguide` montre tous les composants dans tous leurs états. La revue `anti-vibecode` ne relève aucun signe bloquant. Contraste AA vérifié.
- **Point de validation du fondateur : la direction visuelle**, avant de construire les écrans.

### Lot 2 : domaine et données de démonstration (environ 1 session)
- Écrire les types métier alignés sur les entités du TRD §3 : restaurant, plat, catégorie, expérience, ligne, jeton QR, avis, notes par dimension, signalement privé, publication Story, like, visite, transaction de points, récompense, utilisation.
- Créer **deux restaurants fictifs** de Ouagadougou (D-P4), environ 25 plats en FCFA, 40 clients, 6 mois d'historique cohérent (visites, avis, photos, récompenses).
- Écrire des **fonctions pures et testées** pour chaque indicateur de la PRD §7.7, avec leur définition écrite (par exemple « client régulier = au moins N visites vérifiées sur 90 jours », N étant **à valider**).
- **Acceptation** : tests unitaires des calculs verts. Un test garantit que l'adaptateur de démo ne renvoie jamais les données d'un autre restaurant.

### Lot 3 : site public, espace 1 (environ 2 sessions)
- Écrans : accueil, présentation, menu (filtres par catégorie), détail d'un plat (note issue des avis vérifiés), avis, Story Time (galerie, likes réservés aux comptes), infos pratiques (horaires, carte, lien WhatsApp).
- SEO : métadonnées par restaurant, `sitemap.xml`, `robots.txt`, JSON-LD `Restaurant` et `Menu`, textes alternatifs des images.
- **Acceptation** : parcours Playwright « visiteur » vert. Lighthouse mobile ≥ 90 en performance, SEO et accessibilité (en local). Les deux restaurants s'affichent avec leurs identités distinctes.

### Lot 4 : parcours QR et espace client, espace 2 (environ 2 sessions) ★ parcours critique
- Parcours `/r/{slug}/x/{token}` : liste des plats **servis** (D-03), sélection, note par plat et critères, service, accueil, note globale, recommandation, choix public ou privé (D-P1), confirmation et points « en attente de validation ».
- Cas d'erreur simulés avec des jetons de démo : jeton expiré, déjà utilisé, inconnu.
- Compte client : connexion et inscription simulées, profil, visites, points, récompenses.
- **Acceptation** : tests Playwright de chaque branche (avis public, signalement privé sans compte, jeton expiré, jeton déjà utilisé). Le parcours se termine en moins de 90 s sur mobile. Navigation entièrement possible au clavier.

### Lot 5 : tableau de bord, partie 1 (environ 2 sessions)
- Écrans : vue générale, statistiques (graphiques), liste des avis (filtres et recherche), détail d'un avis (avec journal de modération, D-06), réclamations privées (statuts).
- **Création rapide d'une expérience** pour le serveur : table, plats en quelques touches, puis génération du QR (réponse au risque R1).
- **Acceptation** : les indicateurs affichés correspondent aux fonctions du lot 2 (test). Aucun indicateur sans source (D-10). Lisible sur tablette et sur desktop.

### Lot 6 : tableau de bord, partie 2 (environ 2 sessions)
- Écrans : plats, menu, QR (génération, statut, expiration), clients et fiche client (fidélité et valeur **séparées**, D-08), fidélité (règles), récompenses (attribution manuelle, suivi des statuts, D-09), modération de Story Time, paramètres du restaurant.
- 🟡 Écran « Personnel et autorisations » : il figure dans la liste des modules (§6 du PRD) mais pas dans les écrans de la maquette (8.2). **À arbitrer.**
- **Acceptation** : parcours Playwright « responsable » (créer un plat, générer un QR, traiter une réclamation, attribuer puis marquer utilisée une récompense) vert.

### Lot 7 : démonstration hors ligne de la PWA (environ 1 à 2 sessions) 🟡 si D-P5 est validée
- Manifeste, service worker, mise en cache du parcours d'avis, file IndexedDB, clé d'idempotence, synchronisation (Background Sync sur Chromium, rejeu à l'ouverture et sur `online` partout), statut « En attente de synchronisation ».
- **Acceptation** : test Playwright en mode hors ligne (soumettre, revenir en ligne, constater la synchronisation et l'absence de doublon au rejeu). Vérification manuelle sur un vrai téléphone Android.

### Lot 8 : contrôle qualité final (environ 1 à 2 sessions)
- Matrice responsive (360, 390, 768, 1280 et 1440 px) sur tous les écrans, revue `visual-review`, audit d'accessibilité (axe sans violation critique), performance, `npm audit`, revue de code.
- Vérification point par point des 9 critères de la section 8.5.
- **Acceptation** : rapport `docs/QA_REPORT.md` avec les preuves (captures, résultats des tests) et les limites de couverture.

**Total estimé : 14 à 17 sessions de travail.** C'est une estimation indicative, qui dépend des allers-retours sur le design.

## 3. Dépendances entre lots
`0 → 1 → 2 → (3, 4 en parallèle possible) → 5 → 6 → 7 → 8`. Le lot 1 conditionne tout le reste : la direction visuelle doit être validée avant de multiplier les écrans.

## 4. Coûts
- Maquette : **0 €** (tout en local, bibliothèques libres). Seuls les crédits Firecrawl existants servent à la recherche.
- Production future (repère, à revalider) : environ 45 $ par mois au démarrage (Supabase Pro et Vercel Pro), plus le domaine. Voir TECH_RESEARCH_INITIAL §2.

## 5. Risques propres à la maquette
Voir [RISKS_AND_ASSUMPTIONS.md](RISKS_AND_ASSUMPTIONS.md) : R1, R8 et R6 en priorité.

## 6. Objectifs de qualité mesurables (skill senior-frontend, profil `next-app-router`)

Hypothèses retenues : appareil principal = **Android d'entrée de gamme en 4G** (hypothèse H4, à confirmer) ; pages publiques **dépendantes du SEO** ; tableau de bord et compte derrière connexion ; accessibilité **WCAG 2.2 AA**.

| Mesure | Cible (mobile, 75e percentile) |
|---|---|
| LCP (pages publiques) | ≤ 2 000 ms |
| INP | ≤ 200 ms |
| CLS | ≤ 0,1 |
| JavaScript par route | ≤ 150 Ko gzip (site public et parcours QR : viser ≤ 100 Ko) |
| Lighthouse | Accessibilité ≥ 95, Performance ≥ 90 |

## 7. Avancement

| Lot | Statut |
|---|---|
| Phase 0 (préparation) | ✅ Terminée le 2026-12-28 |
| Plan | ✅ Validé par le fondateur le 2026-12-28 (décisions D-17 à D-24) |
| Lot 0 (socle technique) | ✅ Terminé le 2026-12-28 (voir le détail ci-dessous) |
| Lot 1 (direction artistique) | ⏭️ Prochain |
| Lots 2 à 8 | ⏸️ À venir |

### Lot 0 : ce qui a été fait et vérifié
- Next.js 16.5.3, React 19.3.1, **TypeScript 5.9.3** (version par défaut de Next, ce qui règle la question de TS 7), Tailwind 4.3.3, ESLint 10, dans `app/` (`src/`, App Router, alias `@/*`).
- Vitest 5.1.2 + Testing Library + jsdom (alias résolus nativement par Vite, sans plugin supplémentaire).
- Playwright 1.66.1 + axe-core sur 3 projets : `desktop-chrome`, `mobile-android` (Pixel 7), `mobile-iphone` (WebKit, iPhone 14). Fuseau Africa/Ouagadougou, langue fr-FR, tests lancés contre le **build de production**.
- Garde-fous natifs `.claude/hooks/guard.mjs` (liste blanche) + `permissions.deny` : tout Vercel et tout Supabase distant (shell et connecteurs MCP en écriture) bloqués sauf lectures, accès aux `.env*` bloqué (majuscules, globs, Grep/Glob compris). **38 cas testés sur 38 OK**, après correction des contournements relevés par la revue de sécurité automatique.
- Corrections : `lang="fr"`, titre « TablePulse » à la place de « Create Next App ».
- **Résultats** : lint ✅, typecheck ✅, test unitaire 1/1 ✅, build ✅, `npm audit` 0 vulnérabilité ✅, E2E 6/6 ✅, puis **18/18 sur 3 répétitions** (stabilité).
- Note : `next dev` réécrit `app/AGENTS.md`, que l'on conserve dans Git. Ce fichier rappelle de lire `node_modules/next/dist/docs/` avant de coder, car Next 16 diffère de ce qu'on connaît (par exemple, `middleware` est renommé `proxy`).

### Point au 28/12/2026 (soir), branche `dev`
Nouvel ordre demandé par le fondateur. Tout vit dans le navigateur (`src/magasin`), sans back-end.

| Étape | Statut |
|---|---|
| 1. Accueil hybride, navigation, palette | ✅ |
| 2. Commentaires, Story Time (photos de personnes), Repas | ✅ |
| 3. Espace de l'équipe (identification, ticket, QR, impression), parcours client `/x/[jeton]` | ✅ |
| 4. Comptes clients `/compte`, `/compte/photo`, `/membre/[id]` | ✅ |
| 5. Espace du personnel complet (réponses, modération, signalements, statistiques, réglages) | À faire |
| 6. Finitions | À faire |
| 7. Audit de sécurité | À faire |
| 8. Back-end (après validation) : vrai code par membre, SMS client, jeton aléatoire, données partagées | À faire |

Vérifications : 30 tests unitaires, parcours complets sur ordinateur et téléphone avec axe (`tests/e2e`), passage 3D mesuré par `scripts/verifier-passage.mjs`.
