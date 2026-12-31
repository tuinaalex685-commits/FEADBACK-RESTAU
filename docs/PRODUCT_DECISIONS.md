# TablePulse : décisions produit et arbitrages

Chaque entrée porte un identifiant stable. On ne supprime jamais une décision : quand elle est remplacée, elle passe au statut « Remplacée par … ».
Statuts : ✅ Décidée (fondateur) · 🟡 Proposition en attente de validation · 🔁 Remplacée

## A. Décisions déjà prises par le fondateur (brief initial du 2026-12-28)

| ID | Décision |
|---|---|
| D-01 | TablePulse n'est **ni** un logiciel de caisse, **ni** une plateforme de commande, **ni** une marketplace qui classe les restaurants |
| D-02 | Le QR est remis au moment du service et sert **uniquement** au retour d'expérience, jamais à commander |
| D-03 | Le QR est lié à une expérience dont les plats ont été saisis ou confirmés par le personnel. Le client ne peut pas choisir librement un plat du menu |
| D-04 | Les notes sont indépendantes (plat, service, accueil/ambiance, globale, intention de recommander) et ne sont **jamais fusionnées** |
| D-05 | Un avis public exige un compte et une expérience vérifiée. Le signalement privé peut se faire sans compte |
| D-06 | Le restaurant ne peut pas supprimer arbitrairement un avis négatif. Une politique de modération encadre les retraits |
| D-07 | Story Time V1 : **photos uniquement**, avec modération |
| D-08 | Fidélité et valeur commerciale sont deux notions distinctes. Les dépenses ne sont **jamais déduites** des avis ou des QR |
| D-09 | Les récompenses sont décidées par le restaurant. Aucune distribution automatique sans règle validée par lui |
| D-10 | Un indicateur n'est affiché que si sa source de données existe |
| D-11 | Pas d'IA obligatoire en V1 |
| D-12 | PWA installable. Hors ligne seulement pour un client qui a déjà installé l'app. Pas de Wi-Fi local en V1 |
| D-13 | Un seul codebase multi-tenant, données isolées |
| D-14 | Première livraison : **maquette fonctionnelle haut de gamme** avec des données de démonstration signalées comme telles |
| D-15 | Hors maquette : paiement, intégration caisse, IA, commande, vidéo, récompenses automatisées |
| D-16 | Pas de développement de la maquette avant la validation du plan d'implémentation |

## A2. Décisions du fondateur du 2026-12-28 (validation du plan)

| ID | Décision |
|---|---|
| D-17 | **D-P1 validée** : même traitement pour tous les clients quelle que soit la note, aucun filtrage des avis négatifs. Avis public = réputation visible ; signalement privé = remontée directe au responsable. La vérification de consommation garantit l'authenticité, **jamais le contenu** de l'avis |
| D-18 | **D-P5 validée** : démonstration hors ligne conservée. Limite à afficher honnêtement : hors ligne **uniquement si la PWA a déjà été installée et chargée** ; ne jamais prétendre qu'un nouveau visiteur peut l'utiliser sans connexion |
| D-19 | Écran « Personnel et autorisations » **inclus**. Rôles : Propriétaire/Administrateur, Responsable, Serveur, Autre collaborateur autorisé. Principe du moindre privilège |
| D-20 | Fidélité V1 : **1 visite vérifiée = 10 points** ; **client régulier = ≥ 5 visites vérifiées sur 90 jours glissants** ; une visite par expérience vérifiée ; **aucun point lié à la note ou au ton de l'avis**. Règle **configurable par restaurant** (jamais codée en dur) |
| D-21 | **D-P3 validée** : `/r/{slug}` pour la maquette ; architecture prête pour des sous-domaines plus tard ; pages publiques sans compte et pensées SEO |
| D-22 | Superpowers **non installé**. Utiliser les skills identifiés (conception, front, back, sécurité, recherche, tests) |
| D-23 | Lien partageable de démonstration nécessaire **plus tard** (pas au lot 0). Première livraison exploitable en local |
| D-24 | **Priorité lot 5** : saisie terrain d'une expérience en quelques secondes par le serveur (sélection rapide des plats servis, quantités simples, validation rapide, QR généré/associé, vérification fiable). Rappel : ni commande ni caisse — on intervient après le service |
| D-25 | **Remise du QR** (28/12, précisée le même jour) : par défaut, le serveur **montre le QR sur l'écran de son téléphone** et le client le scanne à table, sans matériel. **Option : imprimer le ticket** (QR + plats servis, sans prix) quand le restaurant le souhaite et possède une imprimante (thermique 58/80 mm ou classique). Les deux modes produisent le même ticket |
| D-26 | **Validité du QR : 5 heures** après la saisie (28/12). Passé ce délai, le jeton est expiré et l'avis n'est plus possible |
| D-27 | **Organisation du site** (28/12) : chaque restaurant a son espace public `/r/{slug}` avec Accueil, Menu (note vérifiée sur chaque plat, fiche plat `/menu/{plat}`), Story Time, Avis, Infos. Onglets en pastilles collées en haut ; barre basse réservée aux actions (WhatsApp, Itinéraire, Mon espace). Le parcours QR `/r/{slug}/x/{jeton}` est isolé (sans navigation du site), en 5 étapes : repas, note par plat, mot et photo, publier, merci et points |
| D-28 | **Story Time = galerie communautaire à deux sources** (28/12) : (a) photos jointes à un avis vérifié ; (b) photos publiées seules, sans avis rédigé, par un client ayant une expérience vérifiée. Chaque photo porte le badge « Visite vérifiée ». Règles de départ, à confirmer : compte requis, photo rattachée à une visite vérifiée et publiée dans le délai de validité du QR (5 h), 3 photos au plus par visite, modération (signalement par tous, file de modération, règles de publication : plat ou lieu uniquement, pas de visage d'autrui sans accord, pas de contenu offensant). Le restaurant peut signaler mais ne peut pas supprimer une photo seul (cohérence avec D-17) |
| D-29 | **Compte demandé à la fin du parcours QR** (28/12), au moment de publier, une fois l'avis rédigé ; rien n'est perdu. Respecte D-05 |
| D-30 | **Connexion client par numéro de téléphone + code** (28/12). Simulée dans la maquette ; l'envoi réel de SMS aura un coût en production, à chiffrer plus tard |
| D-31 | **`/` = vitrine TablePulse pour les restaurateurs** avec accès au restaurant de démonstration (28/12). **Administration générale de TablePulse : plus tard**, hors maquette |

## A3. Décisions du fondateur du 2026-12-30 (plateforme multi-restaurants)

Elles remplacent « une installation = un restaurant » et, en cas de conflit, les décisions plus anciennes.

| ID | Décision |
|---|---|
| D-32 | **Plateforme centralisée** : fils publics communs, un profil `/r/{slug}` par restaurant, un compte client unique, une administration TablePulse. Aucun classement des restaurants entre eux (D-01 maintenue) |
| D-33 | **Chaque restaurant saisit lui-même son menu et ses prix**, visibles en premier en ouvrant son profil. Cette saisie sert aussi à la page Repas, aux tickets et aux avis |
| D-34 | **Un seul compte gérant** par restaurant, plus un « mode service » limité à la création de tickets. Remplace les rôles de D-19 |
| D-35 | Avis possible **sans compte avec un QR valable**, sans points ni Story Time. Assouplit D-05 |
| D-36 | Un restaurant **ne retire jamais un avis** : il répond ou le signale, TablePulse décide. Il valide ou refuse les photos Story Time, avec motif. Remplace D-28 sur ce point |
| D-37 | Story Time en **photos au lancement**, vidéo courte plus tard (données déjà prêtes) |
| D-38 | Numéro vérifié par **WhatsApp**, SMS en secours plafonné. Aucun prestataire payant sans accord |
| D-39 | Points **séparés par restaurant**, jamais transférables. Essai gratuit d'un mois, puis abonnement. Un abonnement expiré bloque les nouveaux tickets sans effacer l'historique public |
| D-40 | **But actuel : un prototype pour prospecter** (avec la vidéo), où un propriétaire se projette facilement. La base est la **définitive** : elle passera en offre payante sur le même compte quand des restaurants auront validé |
| D-41 | **B2B2C** : les restaurants paient un abonnement, les clients utilisent TablePulse gratuitement et sans plafond. Vocation panafricaine : pays et ville portés par chaque restaurant |
| D-42 | Capacité **visée** : des milliers de restaurants et des centaines de milliers de clients, sans reconstruire et sans surdimensionner. Ce sont des objectifs, jamais des chiffres à afficher |
| D-43 | Aucune lecture publique ne parcourt une table entière : recherche dans la base, réponses bornées, totaux tenus à l'écriture. Mesuré par `app/mesures` |
| D-44 | Quand la place manque, les restaurants passent **à tour de rôle** (accueil et guide : chaque heure ; page d'une ville : chaque jour). Jamais selon une note ni un paiement |
| D-45 | Garde-fous par restaurant : 300 repas au menu, 40 catégories, 50 récompenses proposées |
| D-46 | Le nom d'un client n'est lisible que s'il signe un avis ou une photo publics |
| D-47 | **Une visite confirmée donne les points même sans avis**, une fois par jour au plus ; un avis négatif n'empêche jamais les points. À tester explicitement |
| D-48 | Le **QR de découverte** (affiché) est distinct du QR du ticket : il ne prouve pas une visite et ne donne aucun point |
| D-49 | Récompenses encadrées : date de fin, quantité limitée, validation unique en salle. Points valables 6 mois après la dernière visite |
| D-50 | Connexion des clients par **Google ou e-mail** ; téléphone facultatif. Précise D-38 |
| D-51 | Essai d'environ 30 jours, **renouvelable par l'administration** |
| D-52 | Étapes clés (scan, avis, inscription, visite, récompense) enregistrées en **ajout seul** ; activités anormales repérées |
| D-53 | Administration : croissance, activité, finances et commercial, par période et par lieu. **Aucun chiffre fictif présenté comme réel** ; dépenses saisies à la main |
| D-54 | Un restaurant s'installe **sans développeur**, étape par étape |
| D-55 | Un paiement ou une dépense s'**annule**, ne s'efface pas. Un paiement s'ajoute après les jours déjà acquis ; seul le plus récent peut être annulé |
| D-56 | **Suspendre** retire la page du site et bloque les tickets, sans rien effacer ; rétablir rend tout. Le motif est obligatoire |

## B. Propositions (historique)

D-P1, D-P3 et D-P5 : validées (voir D-17, D-21, D-18). Les autres propositions sont acceptées implicitement avec le plan, sauf mention contraire du fondateur.

| ID | Proposition | Pourquoi |
|---|---|---|
| D-P1 | **Pas de *review gating*** : « Avis public » et « Signalement privé » sont toujours proposés de la même façon, quelle que soit la note donnée | Google interdit cette pratique, elle pose un risque légal et elle détruirait la crédibilité des avis « vérifiés » (voir BENCHMARK §3) |
| D-P2 | La maquette est le **vrai squelette Next.js** du produit, avec des données simulées derrière une interface d'accès aux données. On branchera Supabase plus tard sans réécrire les écrans | Évite une maquette jetable, pour un coût de départ à peine plus élevé |
| D-P3 | URLs **par chemin** dans la maquette (`/r/{slug}`). Les sous-domaines et domaines personnalisés viendront plus tard, via le middleware | Plus simple à développer, à tester et à indexer. La résolution du restaurant est isolée dans un module unique, ce qui rend l'évolution possible |
| D-P4 | **Deux restaurants fictifs** aux identités visuelles différentes dans la démo | Montre concrètement le multi-tenant et la personnalisation de chaque site |
| D-P5 | Inclure dans la maquette une **démonstration du hors ligne** (vrai service worker et file IndexedDB sur le parcours d'avis) | C'est le point technique le plus risqué et un argument différenciant. Mieux vaut le valider tôt |
| D-P6 | Jetons QR : aléatoires d'au moins 128 bits, stockés hachés, avec expiration, **un seul avis** par expérience, **aucune donnée de facture affichée** | Corrige la faiblesse observée chez Rosuii (lien transféré qui expose la facture) |
| D-P7 | Un commentaire sans note ne modifie jamais la note d'un plat | Fiabilité des statistiques (idée reprise de Rosuii) |
| D-P8 | Canal WhatsApp (bouton de contact du restaurant, réponse aux réclamations) | Signal local fort (O'Restau, usages au Burkina). **Hors maquette** au-delà d'un simple lien `wa.me` |
| D-P9 | Interface **en français uniquement** en V1, avec des textes regroupés pour pouvoir traduire plus tard | Langue du marché de départ |
| D-P10 | Garde-fous par **hooks natifs du projet** (bloquer `vercel --prod` et la lecture ou l'écriture de `.env*`) plutôt que Hookify | Hookify ne fonctionne pas sur ce poste (`python3`). Les hooks natifs n'ont pas de dépendance |
