# TablePulse — Technical Requirements Document (TRD)

Statut : Phase 1 (conception) — architecture à valider avant implémentation (voir IMPLEMENTATION_PLAN.md)
Dernière mise à jour : 2026-12-28

---

## 1. Objectif technique

Architecture **multi-tenant** : plusieurs restaurants partagent la même plateforme, avec séparation stricte des données, de l'identité et des espaces. Chaque restaurant a son site public, son admin, son menu, sa communauté, ses clients, ses avis, ses photos, ses statistiques.

**Un seul codebase pour tous les restaurants.** Infrastructure mutualisée, données isolées.

## 2. Pistes d'architecture (à vérifier, pas figées)

- Next.js + React + TypeScript
- PostgreSQL
- Supabase (base de données, auth, RLS, fonctions)
- Supabase Storage ou CDN objet équivalent pour les photos
- Vercel (ou hébergement comparable)
- Service Workers + IndexedDB (PWA offline)
- Playwright (tests E2E)

Ces choix doivent être revérifiés pour coût, limites et compatibilité réelle avant d'être considérés comme définitifs (voir TOOLS_AUDIT.md). Éviter la multiplication de services payants.

> Note de cohérence projet : plusieurs projets du fondateur (SJP, GMKI, Das'Hair, Pixora…) utilisent déjà Supabase + Vercel + Next.js. Réutiliser cette stack réduit la charge opérationnelle, mais ce n'est pas une raison suffisante en soi — à confirmer sur ses mérites propres pour TablePulse (RLS multi-tenant, coût au volume de restaurants).

## 3. Multi-tenancy — entités à prévoir

Restaurants · Utilisateurs · Membres et rôles · Plats · Catégories de plats · Commandes/expériences · Lignes de commande · QR tokens · Avis · Notes par plat · Évaluations du service · Évaluations globales · Signalements privés · Photos · Publications Story Time · Likes · Visites vérifiées · Points · Transactions de points · Récompenses · Utilisations de récompenses · Consentements · Journaux d'audit.

Règle impérative : **toute opération sensible vérifie côté serveur les droits d'accès ET le restaurant concerné** (isolation tenant, jamais seulement côté frontend).

## 4. Sécurité

- Authentification robuste, autorisation **côté serveur**.
- Row Level Security si Supabase est retenu — isolation multi-tenant vérifiée par tests, pas seulement supposée.
- Gestion des rôles (personnel, niveaux d'accès).
- Protection brute-force, rate limiting API.
- Validation des données, protection injections.
- Gestion sécurisée des sessions, stockage sécurisé des secrets (jamais en clair dans le code).
- Contrôle des uploads, protection des accès non autorisés aux photos/données privées.
- Journalisation des opérations sensibles.
- Sauvegardes + procédure de restauration documentée et testée.
- Gestion du consentement marketing.

### QR codes — exigences de sécurité
- Tokens non prévisibles (cryptographiquement).
- Associés à un restaurant ET à une expérience précise.
- Durée de validité limitée.
- Vérification côté serveur systématique.
- Anti-doublon (une expérience = un avis).
- Gestion de l'expiration.
- Impossible de deviner/modifier un identifiant pour accéder à l'expérience d'un autre client (IDOR).

## 5. Performance et coûts

Éviter : traitements inutiles, appels IA non nécessaires, dépendances coûteuses, fichiers stockés en base, composants frontend excessivement lourds, requêtes SQL inefficaces.

Prévoir : optimisation des images, pagination, chargement progressif. Architecture adaptée à un **lancement progressif**, pas à une charge hypothétique massive dès le jour 1.

## 6. SEO et présence publique

Rendu adapté SEO, métadonnées par restaurant, URLs propres, sitemap, robots.txt, données structurées (schema.org Restaurant/Menu si pertinent), optimisation mobile, performance web, textes alternatifs images.

Ne jamais promettre un référencement automatique — seulement les conditions techniques favorables.

## 7. Architecture PWA

### Mode connecté
Scan QR → parcours de retour d'expérience → soumission → validation serveur → attribution des points après validation.

### Mode hors ligne (client ayant déjà installé/initialisé la PWA)
1. Ouverture sans Internet.
2. Ressources du parcours en cache.
3. Formulaire accessible hors ligne.
4. Rédaction/soumission locale, stockage dans IndexedDB.
5. État affiché : **« En attente de synchronisation »**.
6. Dès reconnexion : tentative de synchronisation automatique.
7. Le serveur revérifie la validité du QR et les règles anti-doublon.
8. Points attribués **uniquement après validation serveur**.

Prévoir un repli pour les navigateurs sans sync en arrière-plan automatique, et déclencher aussi la synchronisation à la réouverture de l'app si connexion disponible.

**Limite assumée** : un nouveau client n'ayant jamais installé la PWA ne peut pas l'utiliser hors-ligne — pas de solution de contournement prévue en V1 (pas de Wi-Fi local restaurant).

Composants techniques à prévoir : manifest, installation, Service Worker, cache des ressources, IndexedDB, file d'attente locale, synchronisation différée, gestion des conflits, gestion des erreurs, **idempotence des soumissions**, états de synchronisation visibles. Données locales limitées au strict nécessaire.

## 8. Tests — couverture attendue

Logique métier · validation des données · authentification · autorisations · isolation entre restaurants · parcours clients · parcours admin · QR codes · synchronisation hors ligne · responsive · accessibilité · sécurité.

Règle : un audit de sécurité doit produire des **résultats, preuves et limites de couverture** — jamais une simple affirmation « c'est audité ».
