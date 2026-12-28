# TablePulse : état actuel du projet

**À lire en premier à chaque reprise de session.**
Dernière mise à jour : 2026-12-28, fin de la session 1 (Phase 0)

## Où on en est
- Phase 0 (préparation) **terminée**. Aucun code applicatif n'a été écrit, conformément au brief.
- **On attend la validation du fondateur** sur [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) et sur les propositions D-P1 à D-P10 de [PRODUCT_DECISIONS.md](PRODUCT_DECISIONS.md).

## Prochaine tâche exacte
Après validation : **lot 0** (initialisation Next.js dans `app/`, Vitest, Playwright, hooks de garde-fou). Si le fondateur modifie le plan, mettre à jour IMPLEMENTATION_PLAN.md avant de commencer.

## Fichiers importants
- Règles : `CLAUDE.md`
- Produit : `docs/product/PRD.md`, `docs/CAHIER_DES_CHARGES.md`, `docs/PRODUCT_DECISIONS.md`
- Technique : `docs/technical/TRD.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/RISKS_AND_ASSUMPTIONS.md`
- Recherches : `research/technical-research/TOOLS_AUDIT.md`, `research/technical-research/TECH_RESEARCH_INITIAL.md`, `research/competitive-research/BENCHMARK_INITIAL.md`

## Environnement (détail dans TOOLS_AUDIT.md)
Windows 11, Node 24.21, npm 11.19, Git 2.55, Claude Code 2.1.285. Le plugin `typescript-lsp` est actif en portée projet, avec TS **6.0.3** en global (TS 7 casse le serveur de langage).

## Problèmes connus
- `python3` n'existe pas réellement (alias du Store) : utiliser `python`.
- Le navigateur Playwright MCP ne résout pas les domaines externes. Il fonctionne en `localhost`.
- Le MCP GitHub ne se connecte pas et `gh` est absent : pas de dépôt distant pour l'instant.

## Tests exécutés
Smoke test du LSP (initialize OK), Playwright MCP sur une page locale (OK). Aucun test applicatif : il n'y a pas encore de code.
