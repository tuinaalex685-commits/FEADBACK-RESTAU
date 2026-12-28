# TablePulse — Cahier des charges et phasage

Dernière mise à jour : 2026-12-28

---

## Phasage global

### Phase 0 — Préparation *(en cours)*
- [x] Dossier `TablePulse` créé (dossier `Projets/TablePulse` de la machine du fondateur)
- [x] Git initialisé
- [x] Audit des outils/plugins/skills/MCP effectué → [TOOLS_AUDIT.md](../research/technical-research/TOOLS_AUDIT.md)
- [x] Outils gratuits pertinents vérifiés disponibles
- [x] Arborescence documentaire créée
- [x] PRD, TRD, cahier des charges enregistrés
- [x] CLAUDE.md créé
- [x] Fichiers de contexte et de suivi créés
- [x] Recherches concurrentielles et techniques démarrées
- [x] Plan d'implémentation détaillé préparé → **validation du fondateur requise avant la Phase 3**

### Phase 1 — Conception produit
- [x] PRD complet → [PRD.md](product/PRD.md)
- [x] TRD complet → [TRD.md](technical/TRD.md)
- [x] Cahier des charges fonctionnel (ce document)
- [ ] Parcours utilisateurs détaillés (wireframes/flows)
- [x] Registre des hypothèses à vérifier → [RISKS_AND_ASSUMPTIONS.md](RISKS_AND_ASSUMPTIONS.md)
- [x] Registre des risques → idem
- [x] Recherche concurrentielle documentée (première passe) → [BENCHMARK_INITIAL.md](../research/competitive-research/BENCHMARK_INITIAL.md)

### Phase 2 — Plan d'implémentation
- [ ] `docs/IMPLEMENTATION_PLAN.md` complet (architecture retenue, arborescence technique, étapes ordonnées, dépendances, tests, critères d'acceptation, risques/solutions, coûts éventuels)
- [ ] **Présenté au fondateur pour validation — pas de développement de la maquette avant accord explicite**

### Phase 3 — Maquette fonctionnelle (première livraison, priorité principale)
Voir §2 ci-dessous pour le détail complet.

---

## 1. Interdictions permanentes du projet

(Rappel — la liste complète des règles impératives vit dans [CLAUDE.md](../CLAUDE.md), celle-ci résume les interdictions spécifiques à la Phase 0/3)

- Ne pas coder la maquette complète avant validation du plan d'implémentation.
- Ne pas construire la base de données définitive avant la Phase 2 validée.
- Ne rien déployer en production.
- Ne souscrire à aucun service payant sans accord préalable.
- Ne prendre aucune décision architecturale irréversible sans la signaler.

## 2. Première livraison : maquette fonctionnelle

### 2.1 Objectif
Donner l'impression d'un véritable logiciel déjà utilisable : navigation entre espaces, interactions principales simulées, données fictives réalistes. **Pas** le système de production complet.

### 2.2 Écrans à concevoir

**Site public**
Accueil restaurant · Présentation · Menu · Détail d'un plat · Avis clients · Story Time · Informations pratiques

**Espace client**
Connexion/inscription · Profil · Historique des visites · Points · Récompenses · Parcours de retour d'expérience · Évaluation des plats · Évaluation du service · Publication d'un avis · Galerie Story Time · Likes

**Tableau de bord restaurant**
Vue générale · Statistiques · Gestion des plats · Gestion du menu · Gestion des QR codes · Liste des avis · Détail d'un avis · Réclamations privées · Clients · Profil client · Fidélité · Récompenses · Story Time · Paramètres du restaurant

### 2.3 Exigences UX/UI
Interface SaaS premium, **pas** un dashboard générique « généré par IA » :
- Identité visuelle cohérente, typographie soignée, hiérarchie visuelle claire
- Espacements maîtrisés, composants cohérents, responsive
- Navigation intuitive, animations discrètes, micro-interactions
- États de chargement, états vides, messages d'erreur, retours visuels après action
- Accessibilité, excellente expérience mobile
- Tableau de bord particulièrement soigné : données lisibles, visualisations utiles
- Site public qui donne envie de découvrir le restaurant
- Parcours client rapide, fluide, rassurant — écrans non surchargés

→ Note : ces exigences recoupent directement les skills `anti-vibecode`, `frontend-senior`, `impeccable`, `visual-review` et `dataviz` déjà disponibles dans cet environnement — à mobiliser systématiquement en Phase 3 (voir TOOLS_AUDIT.md).

### 2.4 Fonctionnement attendu de la maquette
- Interactive, données fictives **clairement identifiées comme données de démonstration**.
- Formulaires, boutons, filtres, menus, navigation : fonctionnels dans la mesure prévue pour la démo.
- Données locales/simulées acceptées — **ne jamais prétendre** qu'elles sont enregistrées en production réelle.

**Hors périmètre explicite de la maquette** : paiement, intégration caisse complète, IA d'analyse des avis, commande de repas, vidéo, récompenses automatisées.

### 2.5 Critères de validation de la maquette
1. Tous les espaces principaux accessibles
2. Parcours principaux compréhensibles
3. Interactions de démonstration fonctionnelles
4. Design cohérent mobile + desktop
5. Aucun écran important inachevé
6. Données de démonstration cohérentes
7. Erreurs visibles corrigées
8. Tests Playwright des parcours critiques : verts
9. Le fondateur peut présenter le produit sans expliquer chaque bouton

## 3. Méthode de travail (cycle par fonctionnalité)

1. Comprendre le besoin → 2. Examiner les dépendances → 3. Définir le comportement attendu → 4. Identifier les risques → 5. Concevoir la solution → 6. Implémenter → 7. Exécuter les tests → 8. Corriger → 9. Vérifier les régressions → 10. Documenter.
