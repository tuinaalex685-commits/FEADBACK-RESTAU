# TablePulse — Product Requirements Document (PRD)

Statut : Projet à initialiser — Phase 1 (conception produit)
Marché de conception initial : Burkina Faso
Responsable du projet : Fondateur du produit
Dernière mise à jour : 2026-12-28

---

## 1. Origine et contexte

TablePulse part d'une observation du fonctionnement des restaurants : ils accueillent des clients, servent des plats, offrent une expérience de service — mais une grande partie de cette expérience reste invisible et inexploitée.

- Un client satisfait d'un plat ne le dit souvent jamais publiquement.
- Un client insatisfait du service repart parfois sans réclamation.
- Un restaurant perd progressivement des clients sans en comprendre la cause précise.
- Les recommandations entre proches, moteur réel de la réputation d'un restaurant, restent dispersées et non structurées.

TablePulse transforme cette expérience quotidienne en informations exploitables, en interactions numériques et en relations durables entre restaurants et clients.

## 2. Problèmes à résoudre

| # | Problème | Description |
|---|----------|-------------|
| 1 | Retours non structurés | Les restaurants n'ont pas de vision précise de la satisfaction client |
| 2 | Diagnostic flou | Une mauvaise expérience (plat / accueil / service / ambiance / prix) n'est pas isolée par cause |
| 3 | Clients mal connus | Difficulté à identifier clients réguliers, à forte valeur, ou en train de partir |
| 4 | Réputation numérique sous-exploitée | Photos et moments vécus ne contribuent pas à la visibilité du restaurant |
| 5 | Fidélisation non structurée | Pas d'outil pour identifier qui récompenser, ni pour suivre les récompenses |

## 3. Réponse produit

TablePulse est une **plateforme numérique de gestion de l'expérience client, de collecte de retours vérifiés, de réputation et de fidélisation** pour les restaurants.

Ce que TablePulse **n'est pas** :
- Pas un logiciel de caisse.
- Pas une plateforme de commande de repas.
- Pas une marketplace qui classe les restaurants entre eux.

Le restaurant garde son fonctionnement habituel (commande auprès du serveur). TablePulse intervient **principalement après la consommation**, pour recueillir l'expérience et construire la connaissance client.

## 4. Vision

Donner à chaque restaurant son propre espace numérique, sa communauté de clients, ses avis vérifiés, ses contenus visuels et son tableau de bord de relation client — pour passer d'une connaissance approximative de sa clientèle à une connaissance structurée et exploitable.

## 5. Utilisateurs

### A. Visiteur public
Consulte sans compte : site du restaurant, menu, prix, photos, avis publics, infos pratiques, Story Time.

### B. Client inscrit
Gère son profil, consulte son historique de visites vérifiées et ses points, publie un avis après une expérience vérifiée, note individuellement les plats consommés, aime/publie des photos Story Time, consulte ses récompenses, signale un contenu. Compte requis pour toute interaction communautaire ou publication.

### C. Responsable du restaurant
Gère les informations du restaurant, le menu et les plats, les QR codes, les avis et réclamations privées, modère les publications, consulte profils clients et historiques, analyse les statistiques, gère points/récompenses (y compris attribution manuelle), consulte l'historique des récompenses.

### D. Personnel autorisé
Niveaux d'accès définis selon les responsabilités — détail exact à fixer en conception technique (voir TRD, gestion des rôles).

## 6. Les trois espaces principaux

### Espace 1 — Site public du restaurant
Identité visuelle propre, nom, logo, infos pratiques, adresse, horaires, coordonnées, menu, plats, prix, photos, avis publics, Story Time.
- Consultable sans inscription, indexable (SEO), adresse web propre par restaurant (domaine personnalisé envisageable plus tard).
- Pas de classement comparatif général imposé par TablePulse entre restaurants.

### Espace 2 — Compte et communauté client
Inscription/connexion, profil, historique d'expériences vérifiées, points de fidélité, badges éventuels, avis publiés, photos publiées, publications aimées, récompenses reçues.
- Consultation publique libre ; interactions réservées aux comptes.

### Espace 3 — Tableau de bord du restaurant (privé)
Modules : vue générale, gestion restaurant, gestion menu/plats, gestion QR codes, gestion avis, gestion réclamations, gestion Story Time, gestion clients, gestion fidélité, gestion récompenses, statistiques/rapports, gestion personnel et autorisations.

## 7. Fonctionnalités détaillées

### 7.1 QR code et preuve de consommation
Le QR code est remis par le serveur **au moment du service**, pas pour commander — il ouvre le parcours de retour d'expérience.

Parcours client :
1. Scan du QR code.
2. Arrivée sur le parcours du restaurant.
3. Identification de l'expérience concernée par le système.
4. Présentation des plats associés à cette expérience.
5. Sélection des plats à évaluer.
6. Évaluation individuelle d'un ou plusieurs plats.
7. Évaluation du service et de l'expérience générale.
8. Choix : publication publique ou signalement privé.
9. Soumission.
10. Validation et enregistrement par le système.

**Règle essentielle** : le client ne doit jamais pouvoir choisir librement un plat du menu en prétendant l'avoir consommé. Le QR doit être lié à une commande/expérience dont les plats ont été renseignés ou confirmés par le personnel. *Pour la première maquette : simuler ce mécanisme avec des commandes de démonstration.*

### 7.2 Évaluation individuelle des plats
Par plat sélectionné : note 1–5, points appréciés, points à améliorer, commentaire facultatif. Critères possibles : goût, présentation, quantité, température, fraîcheur, rapport qualité-prix. Aucun champ n'est obligatoire.

### 7.3 Évaluation de l'expérience globale
Notes **indépendantes**, jamais fusionnées :
- Note du plat
- Note du service
- Note de l'accueil / ambiance
- Note globale de l'expérience
- Intention de recommander

*Exemple de principe : un client peut donner 5/5 au plat, 2/5 au service et 3/5 à l'expérience globale — ces notes ne doivent jamais être moyennées pour masquer cette nuance.*

### 7.4 Avis publics et signalements privés
**Avis public** : compte client requis, expérience vérifiée requise, identité publique contrôlée par le client (pseudonyme ou nom d'affichage), e-mail/téléphone jamais exposés.

**Signalement privé** : accessible depuis une expérience vérifiée, peut être envoyé sans compte si le parcours le permet, transmis uniquement au personnel autorisé, coordonnées facultatives pour être recontacté.

Le restaurant ne peut pas supprimer arbitrairement un avis négatif — une politique de modération / signalement / traitement des abus est nécessaire.

### 7.5 Story Time
Espace communautaire visuel par restaurant : plats, décoration, ambiance, moments entre amis, célébrations, expériences vécues.
- **V1 : photos uniquement**, pas de vidéo.
- Likes réservés aux inscrits. Modération obligatoire : signalement, suppression selon politique claire, contrôle du contenu inapproprié, consentement des personnes identifiables, droits d'usage des photos.
- Une publication prétendant montrer une visite vérifiée doit rester liée à une expérience réelle.

### 7.6 Fidélisation et récompenses
Distinguer explicitement :
- **Fidélité** : nombre de visites, fréquence, régularité, ancienneté.
- **Valeur commerciale** : dépenses cumulées, panier moyen, montants sur une période, fréquence d'achat.

Une dépense exceptionnelle (ex. 50 000 FCFA) ne rend pas automatiquement un client "fidèle" — ces deux notions ne se substituent jamais l'une à l'autre.

Les dépenses ne sont connues que si elles sont renseignées par le personnel ou récupérées d'une caisse intégrée — **jamais déduites** des seuls avis ou QR codes.

**Récompenses** : décidées par le responsable (dessert offert, réduction, repas offert, invitation VIP, avantage spécial…). Le système identifie les clients intéressants mais **ne distribue jamais automatiquement** sans règle validée par le restaurant. Doit enregistrer : client, motif, récompense, date d'attribution, date d'utilisation, statut.

### 7.7 Statistiques et intelligence client
À suivre : nombre d'avis, note moyenne, satisfaction globale/service/accueil, plats les mieux notés/les plus critiqués/les plus photographiés/les plus aimés, visites vérifiées, clients réguliers, clients à forte valeur (si données de dépense existantes), récompenses attribuées/utilisées.

Règle : chaque indicateur a une définition précise et une source de données fiable. **Ne jamais afficher un indicateur dont la donnée source n'existe pas** (ex. "plat le plus commandé" sans données de commande).

L'IA n'est pas requise en V1 — fiabilité du calcul d'abord.

## 8. Expérience hors ligne et PWA

TablePulse doit être une PWA installable. Voir le TRD (section 7) pour l'architecture technique complète : mode connecté vs. hors ligne, file d'attente IndexedDB, synchronisation différée, validation serveur des points uniquement après sync.

**Limite connue et assumée** : un client qui n'a jamais installé/initialisé la PWA ne peut pas l'utiliser hors-ligne — le simple QR code ne résout pas ce cas. Pas de réseau Wi-Fi local en V1.

## 9. Hors périmètre de la première maquette (voir aussi cahier des charges §8.4)

Ne pas construire prématurément : paiement, intégration caisse complète, IA d'analyse des avis, commande de repas, vidéo, récompenses automatisées.

## 10. Décisions produit déjà prises vs. à valider

À tenir à jour dans [docs/PRODUCT_DECISIONS.md](../PRODUCT_DECISIONS.md) au fil du projet — ce PRD contient la vision de départ validée par le fondateur dans le brief initial ; toute évolution doit être tracée là-bas, pas réécrite ici sans historique.
