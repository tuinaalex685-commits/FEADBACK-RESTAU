# Benchmark concurrentiel : première passe

Date : 2026-12-28 · Méthode : Firecrawl (4 recherches, 2 pages lues en entier)
**Limites** : ce n'est pas une étude de marché. Les acteurs locaux trouvés viennent des stores, de Facebook et de TikTok. Leur absence dans les résultats ne prouve pas leur absence sur le terrain. **Une validation terrain à Ouagadougou reste nécessaire.**

## 1. Acteurs internationaux

| Acteur | Positionnement | Ce qui recoupe TablePulse | Différence / leçon |
|---|---|---|---|
| **Rosuii** (Bangladesh) | Caisse (POS) avec une facture digitale | **Le mécanisme le plus proche** : QR sur la facture, lien signé pour **une** commande dans **un** restaurant, note de la commande **et de chaque plat**, un seul avis par commande, notes des plats affichées sur le menu public | C'est un logiciel de caisse, ce que TablePulse n'est pas. **Faiblesse qu'ils reconnaissent eux-mêmes** : le lien ne se révoque pas et un lien transféré expose la facture. → TablePulse doit prévoir des tokens à durée limitée, à usage unique, et ne jamais afficher de données de facture. Bonne idée à reprendre : « un commentaire sans étoiles ne modifie jamais la note d'un plat » |
| **Restocraft** (République tchèque) | Un seul QR pour le menu, l'appel du serveur, les avis et la fidélité | Avis et fidélité réunis | Une option ouvre automatiquement un « dossier client » quand la note est basse. ⚠️ Voir le risque de *review gating* au §3 |
| **Ovation, Sideworks, Momos, Praising** | Enquêtes de satisfaction par QR ou SMS, souvent pour pousser vers les avis Google | Collecte de retours après la visite | Pas de preuve de consommation par plat, pas de site public propre au restaurant, pas de communauté |
| **SevenRooms** | CRM, réservations et réputation, gamme entreprise | CRM et fidélité | Haut de gamme, conçu pour les chaînes occidentales, hors de portée du marché visé |
| **GlobalTips** | Pourboire et avis par QR ou NFC, sans compte | Parcours sans inscription | Centré sur le pourboire |
| **Lien d'avis Google gratuit** | QR vers la fiche Google | Gratuit et universel | **Vrai concurrent par défaut** : TablePulse doit apporter plus que « un QR vers Google » (vérification, détail par plat, connaissance client) |

## 2. Burkina Faso et Afrique de l'Ouest

| Acteur | Ce qu'il fait | Recoupement |
|---|---|---|
| **AfroBite** (Ouagadougou) | Découverte de restaurants en vidéo, commande et paiement | Découverte et commande, ce que TablePulse **n'est pas** |
| **Skany** (étudiants burkinabè) | Menu digital, commande à table « sans attendre le serveur » | Menu QR ; TablePulse ne fait pas de commande |
| **LinkVi** (Ouagadougou) | Menu digital et visibilité en ligne du restaurant | Recoupe l'**Espace 1** (site public) |
| **Bonbiz Food** | Découverte, commande, avis d'utilisateurs | Avis non vérifiés, place de marché |
| **O'Restau** (Côte d'Ivoire) | Réservation, confirmations **WhatsApp et SMS**, promotions, statistiques simples | Statistiques et fiche restaurant. Signal local : **WhatsApp est le canal attendu** |
| **FidélResto** | Cartes de fidélité, QR à présenter en caisse, historique des passages | Recoupe le module fidélité |

### Ce qu'on observe (hypothèses à vérifier)
- **H1** : on n'a trouvé localement **aucun acteur** qui combine des avis **vérifiés par plat**, une connaissance client et des récompenses décidées par le restaurant. Le créneau semble libre, mais ce n'est pas prouvé.
- **H2** : les offres locales misent sur la **commande** ou la **découverte**. Ne pas commander, c'est un parti pris qui doit être expliqué clairement aux restaurateurs (« vous ne changez rien à votre service »).
- **H3** : WhatsApp est le canal de relation client dominant. *Proposition à valider* : bouton « Contacter / partager sur WhatsApp » et réponse aux réclamations privées via WhatsApp.
- **H4** : Android d'entrée de gamme et données mobiles coûteuses (à confirmer par des chiffres). Si c'est vrai, la légèreté des pages et la synchronisation en arrière-plan Chrome/Android jouent en notre faveur (voir la recherche technique).

## 3. Risque relevé : le *review gating*

Le *review gating* consiste à orienter les clients mécontents vers un canal privé et les clients satisfaits vers l'avis public. Google l'interdit dans ses règles sur les avis, et d'autres juridictions l'encadrent. Le PRD prévoit déjà que le client **choisit** entre avis public et signalement privé. **Règle proposée** : les deux options sont toujours présentées de la même façon, **quelle que soit la note**, et une note basse ne doit jamais déclencher un détournement vers le privé. *À valider par le fondateur* (voir PRODUCT_DECISIONS.md, point D-P1).

## 4. Différenciation à affirmer (proposition)
1. **Preuve de consommation par plat** : personne localement, Rosuii seulement à l'international, et via une caisse.
2. **Un site propre à chaque restaurant, sans classement** entre eux (à l'opposé d'AfroBite et Bonbiz).
3. **Story Time** : la communauté visuelle du restaurant, liée à des visites réelles.
4. **Fidélité et valeur commerciale séparées**, récompenses décidées par l'humain.
