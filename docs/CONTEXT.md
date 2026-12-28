# TablePulse : état actuel du projet

**À lire en premier à chaque reprise de session.**
Dernière mise à jour : 2026-12-28, fin du lot 0

## Où on en est
- Plan validé par le fondateur (décisions D-17 à D-24 dans [PRODUCT_DECISIONS.md](PRODUCT_DECISIONS.md) : fidélité 10 pts/visite, client régulier ≥ 5 visites sur 90 j, rôles du personnel, hors ligne conservé, priorité à la saisie terrain au lot 5).
- **Lot 0 terminé et vérifié** : socle Next.js dans `app/`, tests unitaires et E2E, garde-fous. Détail et résultats dans [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) §7.
- Aucun écran produit n'existe encore. La page `/` est une simple page de contrôle.

## Prochaine tâche exacte
**Lot 1 : direction artistique et design system.** Charger les skills `frontend-design`, `frontend-senior`, `anti-vibecode` et `impeccable`. Rédiger `docs/DESIGN.md` (identité TablePulse + thème par restaurant), définir les tokens, choisir les polices, créer les composants et la page `/_styleguide`. **Arrêt obligatoire pour faire valider la direction visuelle par le fondateur avant les écrans.**

## Commandes (depuis `app/`)
`npm run dev` · `npm run check` (lint, types, tests, audit) · `npm run test:e2e` (build de production sur le port 3100, puis 3 appareils)

## Fichiers importants
- Règles : `CLAUDE.md` · Garde-fous : `.claude/hooks/guard.mjs` (actifs seulement dans une session ouverte sur le dossier TablePulse)
- Produit : `docs/product/PRD.md`, `docs/CAHIER_DES_CHARGES.md`, `docs/PRODUCT_DECISIONS.md`
- Technique : `docs/technical/TRD.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/RISKS_AND_ASSUMPTIONS.md`
- App : `app/playwright.config.ts`, `app/vitest.config.mts`, `app/tests/e2e/`, `app/src/app/`
- Recherches : `research/`

## Problèmes connus
- `python3` n'existe pas réellement (alias du Store) : utiliser `python`.
- Le navigateur Playwright MCP ne résout pas les domaines externes. Il fonctionne en `localhost`.
- Dépôt distant : `origin` = https://github.com/tuinaalex685-commits/FEADBACK-RESTAU (branche `main`, **public** au 2026-12-28). Push en HTTPS via Git Credential Manager. Le MCP GitHub ne se connecte pas et `gh` est absent.
- Next 16 : `middleware` devient `proxy`. Lire `app/node_modules/next/dist/docs/` avant d'utiliser une API Next.

## Tests exécutés (fin du lot 0)
lint ✅ · typecheck ✅ · Vitest 1/1 ✅ · build ✅ · npm audit 0 vulnérabilité ✅ · Playwright 6/6 ✅ puis 18/18 sur 3 répétitions ✅ · garde-fous 38/38 ✅
