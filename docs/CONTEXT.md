# TablePulse : état actuel du projet

**À lire en premier à chaque reprise de session.**
Dernière mise à jour : 2026-12-28, fin du lot 2

## Où on en est
- Plan validé (décisions D-17 à D-31 dans [PRODUCT_DECISIONS.md](PRODUCT_DECISIONS.md)).
- **Lot 1 et lot 1b terminés** : design system sur `/styleguide` (direction visuelle validée par le fondateur), 9 photos de plats sous licence libre, ticket 3D recto/verso, impression, carrousel 3D.
- **Animation 3D** : scène Blender (assiette et ticket, `app/scripts/blender/`) animée par Remotion (`app/src/remotion/`), chargée à la demande. Remotion est gratuit pour un particulier ou une entreprise de 3 personnes au plus ; au-delà, une licence entreprise est nécessaire.
- **Lot 2 terminé** : types métier (`app/src/domain/types.ts`), indicateurs purs et testés (`app/src/domain/indicateurs.ts`), deux restaurants fictifs et 6 mois d'historique déterministe (`app/src/data/demo/`), interface `DataSource` (`app/src/data/source.ts`) avec isolation par restaurant testée.
- Seuils encore **à valider** par le fondateur : 3 notes minimum pour classer un plat ; client à forte valeur = 60 000 FCFA de dépenses saisies sur 90 jours.

## Prochaine tâche exacte
**Lot 3 : site public `/r/{slug}`** (Accueil, Menu, Story Time, Avis, Infos ; D-27). Exigence du fondateur (28/12) : une **navigation très au-dessus de celle du site Mari's** (`Projets/maris-beauty/src/components/layout/EnTete.tsx` : en-tête qui se cache et revient, pastille active qui glisse, barre au pouce, menu plein écran en cercle, défilement doux Lenis, barre de progression), plus des **illustrations 3D Blender** soignées. Skills : `frontend-design`, `frontend-senior`, `impeccable`, `marketing`, `anti-vibecode`. Les écrans lisent les données via `donnees` (`@/data`), jamais directement.

## Commandes (depuis `app/`)
`npm run dev -- --port 3200` · `npm run check` (lint, types, tests, audit) · `npm run test:e2e` (build de production sur le port 3100, puis 3 appareils ; iPhone en un seul worker)

## Fichiers importants
- Règles : `CLAUDE.md` · Garde-fous : `.claude/hooks/guard.mjs`
- Produit : `docs/product/PRD.md`, `docs/CAHIER_DES_CHARGES.md`, `docs/PRODUCT_DECISIONS.md`
- Technique : `docs/technical/TRD.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/RISKS_AND_ASSUMPTIONS.md`
- App : `app/src/ui/` (composants), `app/src/domain/`, `app/src/data/`, `app/src/remotion/`, `app/tests/`

## Problèmes connus
- `python3` n'existe pas réellement (alias du Store) : utiliser `python`.
- Après un `npm install`, redémarrer le serveur de dev (il ne recompile plus sinon).
- WebKit plante sous Windows avec plusieurs workers : le projet iPhone tourne en un seul worker.
- Dépôt distant : `origin` = https://github.com/tuinaalex685-commits/FEADBACK-RESTAU (branche `main`, **public**). Ne rien y mettre de personnel.
- Next 16 : `middleware` devient `proxy`. Lire `app/node_modules/next/dist/docs/` avant d'utiliser une API Next.

## Tests exécutés (fin du lot 2)
lint ✅ · typecheck ✅ · Vitest 32/32 ✅ · Playwright 24/24 (desktop, Android, iPhone) ✅ · axe 0 violation ✅ · npm audit 0 vulnérabilité ✅
