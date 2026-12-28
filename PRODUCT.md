# Product

<!-- impeccable:product-schema 1 -->

## Platform

web (PWA installable, mobile d'abord)

## Users

- **Restaurateur (acheteur, public prioritaire de la maquette)** : propriétaire ou responsable d'un **restaurant établi** (salle, service à table, gamme moyenne à haute, Ouagadougou : Ouaga 2000, Koulouba…). Il veut savoir ce que ses clients pensent de chaque plat et du service, reconnaître ses habitués et les récompenser. Il consulte son tableau de bord sur téléphone et sur ordinateur.
- **Serveur** : enregistre, en quelques secondes et au milieu du service, les plats réellement servis à une table, puis remet le QR. Usage debout, une main, pressé.
- **Client du restaurant** : après le repas, scanne le QR, note les plats servis, le service et l'accueil, choisit avis public ou signalement privé. Souvent sur Android, connexion parfois instable.
- **Visiteur public** : découvre le site du restaurant (menu, prix, photos, avis vérifiés, Story Time) sans compte.

## Product Purpose

Transformer l'expérience vécue au restaurant en retours **vérifiés** et exploitables : quel plat plaît ou déçoit, ce que vaut le service, qui revient et qui part. Réussite : le restaurateur décide mieux (cuisine, service, fidélisation) et sa réputation repose sur des avis authentiques.

## Positioning

La **preuve de consommation par plat** : le QR est lié à une expérience dont les plats ont été saisis par le personnel ; on ne peut noter que ce qu'on a réellement mangé. Chaque restaurant a son propre site, sans classement entre restaurants. Ni caisse, ni commande, ni marketplace.

## Operating Context

Commande classique auprès du serveur ; TablePulse intervient **après le service**. Le serveur crée l'expérience (table, plats, quantités) et remet le QR. Le client répond en ligne ou hors ligne (PWA déjà installée). Le restaurateur pilote : avis, réclamations, clients, fidélité, récompenses, Story Time, personnel. Canal relationnel local dominant : WhatsApp. Montants en FCFA.

## Capabilities and Constraints

- Notes indépendantes jamais fusionnées : plat, service, accueil/ambiance, globale, intention de recommander.
- Même traitement de tous les avis quelle que soit la note ; aucun filtrage des avis négatifs.
- Fidélité V1 : 1 visite vérifiée = 10 points ; client régulier = ≥ 5 visites vérifiées sur 90 jours glissants ; aucun point lié à la note ; règle configurable par restaurant.
- Rôles : Propriétaire/Administrateur, Responsable, Serveur, Autre collaborateur ; moindre privilège.
- Story Time V1 : photos uniquement. Pas de paiement, caisse, commande, IA ni vidéo dans la maquette.
- Hors ligne uniquement si la PWA a déjà été installée et chargée.
- Indicateur affiché seulement si sa donnée source existe.
- Détail : `docs/product/PRD.md`, `docs/PRODUCT_DECISIONS.md`.

## Brand Commitments

- Nom de travail : **TablePulse**. Interface en français.
- **DA imposée par le fondateur** (vidéo de référence `Downloads/EXEMPLE DE SITE WEB.mp4`, style aquidev.com, à adapter, jamais copier) : fond crème chaud, noir profond pour les sections sombres, **une seule couleur d'accent vive**, grands blocs très arrondis, titres en grotesque grasse avec un mot-clé en serif italique, petites étiquettes monospace, boutons pilule avec flèche dans un rond, tuiles de choix qui passent au noir à la sélection, barre de navigation noire flottante en bas sur mobile.
- Tableau de bord : **même DA en version sobre** (dense, lisible, sans gros effets). L'énergie visuelle va aux sites publics et au parcours client.
- Exigence du fondateur : **rien qui « pue l'IA »**.

## Evidence on Hand

Aucune donnée réelle : ni restaurant partenaire, ni avis, ni photo, ni témoignage, ni chiffre d'usage. Toute donnée de la maquette est fictive et **signalée comme démonstration**. Ne jamais inventer de clients, témoignages, logos ou statistiques présentés comme réels.

## Product Principles

1. La vérité avant la flatterie : un avis vérifié et nuancé vaut plus qu'une bonne note.
2. Le serveur ne doit jamais ralentir : saisie terrain en quelques secondes.
3. Le restaurateur voit des faits sourcés, jamais des chiffres sans origine.
4. Chaque restaurant garde sa propre identité ; TablePulse s'efface derrière lui côté public.
5. Léger et fiable sur Android d'entrée de gamme et réseau instable.

## Accessibility & Inclusion

WCAG 2.2 AA. Cibles tactiles ≥ 44 px, notation par étoiles utilisable au clavier et au lecteur d'écran, aucune information transmise par la couleur seule, `prefers-reduced-motion` respecté.
