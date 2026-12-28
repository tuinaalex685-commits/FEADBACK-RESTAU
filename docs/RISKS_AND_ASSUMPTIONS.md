# TablePulse : registre des risques et des hypothèses

Dernière mise à jour : 2026-12-28

## Hypothèses à vérifier

| ID | Hypothèse | Comment la vérifier | Statut |
|---|---|---|---|
| H1 | Aucun acteur local ne combine avis vérifiés par plat, connaissance client et récompenses | Entretiens avec 5 à 10 restaurateurs à Ouagadougou | Non vérifiée |
| H2 | Les restaurateurs accepteront de **saisir les plats servis** (condition de la preuve de consommation) | Tester le temps de saisie avec un serveur : objectif de moins de 15 s par table | Non vérifiée, **risque produit n°1** |
| H3 | Les clients scanneront un QR après le repas sans incitation forte | Pilote : mesurer le taux de scan | Non vérifiée |
| H4 | Le parc de clients est surtout sous Android et Chrome, donc la synchronisation en arrière-plan est disponible | Statistiques navigateur par pays, puis données réelles du pilote | Non vérifiée |
| H5 | Le personnel pourra renseigner les dépenses (valeur commerciale) | Entretiens | Non vérifiée |
| H6 | WhatsApp est le canal privilégié pour la relation restaurant-client | Entretiens | Indice (benchmark) |

## Risques

| ID | Risque | Gravité | Réponse prévue |
|---|---|---|---|
| R1 | La saisie des plats par le personnel est trop lourde, donc QR non distribués et absence de données | Élevée | Parcours de création d'expérience en 3 touches dans le tableau de bord, plats fréquents en un clic. À montrer dans la maquette |
| R2 | Fuite de données entre restaurants | Critique | RLS et tests automatisés d'isolation obligatoires avant toute production |
| R3 | Abus des QR (devinette, rejeu, partage, faux avis) | Élevée | D-P6, limitation de débit, journal d'audit |
| R4 | *Review gating* ou suppression d'avis négatifs, d'où une perte de crédibilité et un risque légal | Élevée | D-06, D-P1, journal de modération |
| R5 | Photos de personnes sans leur consentement, contenus inappropriés | Élevée | Case de consentement à la publication, modération avant ou après publication (à décider), signalement |
| R6 | iOS ne synchronise pas en arrière-plan et peut purger IndexedDB, d'où des avis hors ligne perdus | Moyenne | Rejeu à l'ouverture et sur `online`, statut visible, limite expliquée au client |
| R7 | Coûts d'hébergement qui augmentent avec les photos (egress) | Moyenne | Compression et redimensionnement au téléversement, format WebP/AVIF, CDN, pagination |
| R8 | Une maquette « qui fait IA » nuit à la crédibilité commerciale | Moyenne | Skills `anti-vibecode`, `impeccable`, `visual-review` et revue du fondateur à chaque lot |
| R9 | TypeScript 7 incompatible avec certains outils | Faible | TS 6.0.x par défaut (voir TOOLS_AUDIT) |
| R10 | Protection des données personnelles (téléphone, e-mail, historique de visites) : cadre burkinabè (loi 001-2021/AN, CIL) | Moyenne | À étudier avant la production : consentement, durée de conservation, droit de suppression |
