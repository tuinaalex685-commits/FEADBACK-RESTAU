# TablePulse : reconception de l'expérience publique

> **Périmé pour la 3D (30/12) :** elle a été retirée, trop lourde sur téléphone. Le design en vigueur est décrit dans [CONTEXT.md](CONTEXT.md).

Statut : 🟡 **en attente de validation du fondateur**. Rien de ce qui suit n'est codé.
Date : 2026-12-28

---

## 1. Audit de l'existant

### Ce qui marche, ce qui est une image

| Élément | État réel |
|---|---|
| Pages publiques d'un restaurant (accueil, Story Time, plats, fiche plat, infos) | Elles fonctionnent, mais avec des **données fictives** écrites dans le code |
| Bouton cœur | Il réagit, mais le « j'aime » reste **dans le téléphone de la personne**. Personne d'autre ne le voit |
| Recherche de plat | Fonctionne sur ordinateur, **en panne sur téléphone** (voir plus bas) |
| Saisie du serveur | **Démonstration** dans `/styleguide` : liste de plats fixe, rien n'est enregistré |
| Ticket et QR | Le ticket s'affiche et s'imprime, mais son QR mène à une adresse de démonstration. **Le parcours client derrière n'existe pas** |
| Formulaire d'avis | Démonstration dans `/styleguide` : rien n'est envoyé |
| Mon espace (`/compte`) | Page provisoire, pas de connexion |
| Tableau de bord, personnel, fidélité | Aucun écran. Les types et les calculs existent et sont testés |
| Base de données, comptes, stockage photo, droits d'accès | **Rien** |

### Deux versions existent
- **En ligne** (commit 9de34ba) : l'ancienne version, avec menu et étoiles.
- **Sur l'ordinateur, non envoyée** : la refonte sans étoiles (commentaires, cœurs, Story Time, plats aimés). Chaque envoi sur `main` met le site en ligne.

### Tests de la version non envoyée
- Types : aucune erreur. Tests de calcul : 35 sur 35. Construction du site : réussie.
- Tests dans le navigateur : **71 sur 75**. Les 4 échecs sont le même test, « la recherche mène aux commentaires d'un plat », sur Android et iPhone, pour les deux restaurants. Cause pas encore trouvée ; le correctif précédent ne suffit pas.
- Défaut vu sur les captures, **non couvert par les tests** : sur ordinateur, l'accueil déborde en largeur (2 141 px pour un écran de 1 440).

### À garder
La couche d'accès aux données (`DataSource`, isolée par restaurant), les types métier, les calculs testés, les thèmes par restaurant, la saisie serveur en tuiles, le ticket, les tests et les contrôles d'accessibilité.

### À revoir
- L'accueil : propre mais plat. Les commentaires forment une liste, sans photo ni rythme.
- L'animation 3D du parcours et le carrousel : ils restent dans `/styleguide`, hors du site public.
- Trois bibliothèques d'animation sont installées (Motion, Lenis, Remotion). Remotion sert à la vidéo et n'a pas sa place sur les pages publiques.

---

## 2. Architecture de l'expérience

### Navigation
Trois onglets : **Commentaires · Story Time · Repas**. Les infos pratiques (adresse, horaires, téléphone, itinéraire) restent à un toucher, dans l'en-tête et en bas de page. « Plats aimés » disparaît comme onglet.

| Adresse | Contenu |
|---|---|
| `/r/{resto}` | Arrivée courte (nom, ambiance, ouvert ou fermé), puis le fil des commentaires |
| `/r/{resto}/story` et `/story/{id}` | Galerie, puis vue détaillée |
| `/r/{resto}/repas` et `/repas/{plat}` | Recherche, puis tout ce qu'on sait d'un plat |
| `/r/{resto}/membre/{id}` | Profil public, réservé aux personnes connectées |
| `/r/{resto}/infos` | Présentation, horaires, plan, contact |
| `/r/{resto}/x/{jeton}` | Parcours QR, isolé du reste du site |
| `/compte` | Espace client, commun à tous les restaurants |
| `/dashboard/{resto}` | Espace du restaurant |

Les anciennes adresses (`/menu`, `/plats`, `/avis`) sont redirigées.

### Passages d'un espace à l'autre
- **Commentaire → repas** : toucher la photo ou le nom du plat ouvre la page du plat ; la photo s'agrandit pour devenir l'en-tête.
- **Story → plat** : même geste. Depuis le plat, « Vu dans Story Time » ramène aux photos.
- **Nom ou photo de profil** : profil si on est connecté, sinon une petite invitation à se connecter, sans quitter la page.
- **QR → avis** : `Donner mon avis` ou `Signaler un problème`, de même taille, avant toute note. Après l'envoi : merci, lien vers l'avis publié, puis proposition de compte.

### Ce qui manquait dans le brief
1. **Une table a plusieurs clients.** Aujourd'hui, un QR donne un seul avis : à quatre, trois personnes ne peuvent pas parler. Le serveur doit indiquer le nombre de couverts, et le QR accepte autant d'avis.
2. **Rattacher un avis après coup.** Sans compte, l'avis doit rester récupérable depuis le même téléphone pour être relié au compte créé ensuite, modifié ou supprimé.
3. **Un arbitre.** Si le restaurant modère seul, il peut cacher ce qui le gêne. Il faut un minimum d'administration TablePulse.
4. **Un restaurant qui démarre à zéro.** Le premier jour, les trois catégories sont vides. Ces écrans vides doivent être dessinés comme de vrais écrans.
5. **Le refus d'être photographié.** Toute personne visible sur une photo doit pouvoir demander son retrait, même sans compte.

---

## 3. Direction artistique

**Idée directrice : la table qu'on partage.** Les photos des clients sont la matière principale ; l'interface s'efface. On garde le fond clair, l'encre, la mangue et la typographie Archivo serrée. Chaque restaurant garde sa couleur.

### Pourquoi la 3D précédente a déçu
Des objets modélisés qui flottent, sans rapport avec un vrai plat. Refaire un modèle 3D pour chaque plat de chaque restaurant coûterait cher et ne tiendrait pas à grande échelle.

**Proposition : donner du relief aux vraies photos.** La photo du poulet braisé devient un volume : elle bouge légèrement avec le doigt, la lumière glisse dessus. L'effet s'applique automatiquement à toutes les photos, de tous les restaurants.

### Par catégorie

| | Commentaires | Story Time | Repas |
|---|---|---|---|
| Composition | Une publication après l'autre, pleine largeur : auteur, texte en grand, puis photo du repas | Galerie à hauteurs variées ; vue détaillée plein écran | Écran presque vide, une grande barre de recherche |
| Couleur | Fond clair, cœur rouge | Fond encre, titre mangue ou couleur du restaurant | Fond clair ; la couleur vient de la photo du plat |
| Animation 2D | Cœur qui bat au toucher, compteur qui roule | Les lettres STORY TIME se composent, puis s'écartent pour laisser passer les photos | Les exemples défilent dans la barre ; les résultats se rangent pendant la frappe |
| Animation 3D | Relief léger de la photo au centre de l'écran | Les photos arrivent en profondeur, comme des tirages posés sur une table | La photo du plat choisi prend du relief et devient l'en-tête |
| Durée | Moins de 0,4 s | 1,2 s la première fois, version courte ensuite | Moins de 0,4 s |

Plusieurs plats dans un même commentaire : une photo principale et des vignettes, chacune avec son plat et son appréciation.

### Technologies

| Outil | Décision | Raison |
|---|---|---|
| CSS, `<ViewTransition>` | Oui, en premier | Déjà en place, presque gratuit en poids |
| Motion | Oui | Déjà installé, couvre les gestes et le titre animé |
| Shader WebGL avec OGL | Oui, pour le relief et l'entrée de Story Time | Bibliothèque bien plus petite que Three.js, suffisante pour animer des photos |
| Three.js / React Three Fiber | Pas maintenant | Utile seulement pour de vrais objets 3D. Compatible avec notre version de React si le besoin apparaît |
| GSAP / ScrollTrigger | Non | Gratuit, mais ferait doublon avec Motion |
| Rive, Lottie | Non | Un cœur et une coche se font très bien en CSS |
| Remotion | Hors du site public | Outil de vidéo |

### Téléphones modestes
Le contenu s'affiche d'abord, les effets se chargent ensuite. Pas de WebGL si la personne a demandé moins d'animations, si elle économise ses données ou si le téléphone est faible : elle voit alors la même page avec un simple fondu. Une seule scène WebGL à la fois, arrêtée hors de l'écran.

### Références consultées
- **Restaurant GEM** (nommé sur Awwwards, oct. 2025) : animation d'entrée, aperçu du plat au survol, transitions de page. Le mouvement y est volontairement discret.
- **GOOD Meat** (Awwwards) : récit culinaire en Three.js et shaders, avec du son. Très fort, mais c'est un site de marque qu'on visite une fois, pas un outil quotidien.

Limite : j'ai lu leurs fiches, je n'ai pas encore observé leurs animations en mouvement. À faire avant le prototype.

---

## 4. Architecture technique

### Serveur et données
Recommandation : **Supabase** (PostgreSQL, comptes, stockage photo, isolation par restaurant dans la base), branché derrière `DataSource` pour garder les écrans. L'offre gratuite devrait suffire pour développer ; ses limites sont à revérifier avant de l'ouvrir. **Aucun projet ne sera créé sans ton accord.**

### Modèle de données : ce qui change

| Table | Changement |
|---|---|
| Expérience | + nombre de couverts |
| Jeton QR | nouvelle : empreinte du jeton, expiration, nombre d'avis restants |
| Avis | client facultatif, pseudonyme, preuve de rattachement |
| Story | 1 à 3 photos (une seule aujourd'hui) |
| J'aime | nouvelle : un par compte **ou** par navigateur, unique par publication |
| Réponse du restaurant | nouvelle : une réponse publique par avis |
| Signalement de contenu | nouvelle, distincte du signalement privé d'un problème |
| Journal de modération | nouvelle, en ajout seul : qui, quoi, motif, date |
| Profil public | nouvelle : pseudo, photo, visibilité choisie par le client |

### Règles vérifiées par le serveur, jamais seulement par l'écran
- **QR** : jeton impossible à deviner, seule son empreinte est stockée. Vérifiés à chaque envoi : restaurant, expiration (5 h), places restantes, plats réellement servis.
- **J'aime sans compte** : identifiant anonyme signé dans un cookie, un par publication, fréquence limitée. En navigation privée, on peut toujours tricher un peu. Donc ces cœurs ne donnent **ni points, ni classement**.
- **Photos** : type et taille contrôlés, image réencodée, **position GPS supprimée**, adresse non devinable.
- **Isolation** : la base refuse elle-même toute lecture d'un autre restaurant ; un test automatique essaie de tricher.
- **Signalement privé** : table séparée, jamais lue par une page publique.
- **Tableau de bord** : le restaurant voit les visites de ses clients chez lui, jamais ailleurs.

### Droits du personnel

| Action | Propriétaire | Administrateur | Responsable | Serveur | Modérateur |
|---|:-:|:-:|:-:|:-:|:-:|
| Créer une expérience et son QR | ✓ | ✓ | ✓ | ✓ | |
| Répondre aux avis | ✓ | ✓ | ✓ | | ✓ |
| Modérer (motif obligatoire) | ✓ | ✓ | ✓ | | ✓ |
| Lire les signalements privés | ✓ | ✓ | ✓ | | |
| Gérer les plats et les prix | ✓ | ✓ | ✓ | | |
| Clients, points, récompenses | ✓ | ✓ | ✓ | | |
| Gérer l'équipe | ✓ | ✓ | | | |
| Nommer un administrateur, fermer l'espace | ✓ | | | | |

### Recherche
Tolérance aux accents et aux fautes. Une carte tient en quelques dizaines de plats : la recherche peut se faire dans le téléphone, donc instantanément.

### Référencement
Une page indexable par plat, plan du site, fiche `Restaurant` et `Menu`. **Google n'accorde pas les étoiles aux avis qu'un établissement publie sur lui-même** ([règle officielle](https://developers.google.com/search/docs/appearance/structured-data/review-snippet)). Il ne faut donc pas promettre d'étoiles dans Google aux restaurateurs.

### Limites connues
Sans connexion, seul un client qui a déjà ouvert l'application peut écrire. Les cœurs anonymes restent approximatifs. Une photo publiée peut avoir été copiée avant son retrait.

---

## 5. Plan par phases

| Phase | Objectif et contenu | Dépend de | Terminé quand |
|---|---|---|---|
| **1. Base saine** | Corriger la recherche sur téléphone et le débordement sur ordinateur. Envoyer sur une branche de test au lieu de la mise en ligne directe | Ton accord | 75 tests sur 75, plus un nouveau test « aucun débordement » |
| **2. Expérience publique** | Les trois catégories, les passages entre elles, les infos, les écrans vides, avec données fictives. Animations simples. Un prototype séparé de l'entrée Story Time | 1, D-A, D-D, D-F | Parcours visiteur testé sur 3 appareils, accessibilité sans violation, prototype jugé par toi **sur ton téléphone** |
| **3. Socle serveur** | Base, isolation, comptes du personnel et des clients, stockage photo, cœurs partagés | 2, accord Supabase | Un cœur donné sur un téléphone se voit sur un autre ; les tests d'intrusion entre restaurants échouent tous |
| **4. Saisie et QR** | Saisie serveur, couverts, QR, avis sans compte, signalement privé, rattachement au compte | 3, D-B, D-C | Saisie en moins de 15 s, avis en moins de 90 s ; QR expiré, épuisé ou modifié refusé |
| **5. Communauté** | Profils, publication Story Time, consentement, signalement, file de modération, arbitrage TablePulse | 4, D-E, D-G | Aucune donnée privée visible sur un profil (test automatique) ; chaque retrait est journalisé |
| **6. Espace restaurant** | Avis et réponses, plats, clients, fidélité, statistiques, équipe | 4 et 5, D-H | Chaque rôle testé, y compris ce qui lui est interdit ; aucun chiffre sans source |
| **7. Immersion et lancement** | Relief des photos, entrée Story Time complète, hors ligne, référencement, audit de sécurité, pilote | 6 | Page affichée en 2 s ou moins sur un Android modeste ; aucune faille critique ; un restaurant pilote l'utilise |

---

## 6. À valider

### Ce que je recommande de changer dans tes idées
1. **« Repas » totalement vide au départ** : risqué. Quelqu'un qui ne connaît pas la carte ne sait pas quoi taper. Je propose la barre, quatre photos de plats qui donnent envie, et un lien discret « toute la carte ».
2. **Copier le plein écran de TikTok** : il marche pour la vidéo. Avec « Viande tendre. » sans photo, l'écran serait vide. Je propose un fil continu, avec de grandes photos quand il y en a.
3. **Repas et dates visibles sur le profil** : cela révèle où et quand quelqu'un mange. Je propose de ne montrer que ce que la personne a elle-même publié, sans date précise.
4. **Des effets 3D partout** : ils fatiguent et vident la batterie. Un seul grand moment, l'entrée de Story Time ; du relief discret ailleurs.

### Décisions

| ID | Question | Recommandation | Remplace |
|---|---|---|---|
| D-A | Tu as dit « pas d'étoiles », mais le brief demande des notes | **Cinq mots** : Décevant, Moyen, Correct, Bon, Excellent. Le public voit le mot, et sur un plat « 14 clients sur 17 l'ont trouvé bon ou excellent ». Le restaurant garde les calculs déjà faits | – |
| D-B | Un avis public sans compte ? | **Oui**, le QR prouve la visite. Pseudonyme libre, « Client vérifié » par défaut. Le compte est proposé après, il sert aux points et à l'historique | D-05, D-29 |
| D-C | Combien d'avis par QR ? | **Un par couvert** déclaré par le serveur | D-P6 |
| D-D | Cœurs sans compte ? | **Oui**, sans effet sur les points ni sur l'ordre des plats, calculé sur les appréciations vérifiées | – |
| D-E | Profil public ? | **Oui, pour les personnes connectées**, limité aux publications faites dans ce restaurant. Le client peut le masquer | « profil non ouvrable » |
| D-F | Que devient la refonte non envoyée ? | **La garder comme base** de la phase 2, sans la mettre en ligne avant correction | – |
| D-G | Qui modère Story Time ? | Compte requis pour publier, 3 photos au plus. Photo vérifiée **avant** publication. Le restaurant peut refuser avec un motif de la liste, l'auteur peut contester, **TablePulse tranche** | Précise D-28, avance une partie de D-31 |
| D-H | Rôles | Les cinq rôles du tableau | D-19 |

### Risques

| Risque | Gravité | Réponse |
|---|---|---|
| Les serveurs ne saisissent pas les plats : pas de QR, pas d'avis, pas de communauté | **Critique** | Faire essayer la démo de saisie à un vrai serveur **dès la phase 2**, chronomètre en main |
| Trois catégories vides au lancement | Élevée | Écrans vides soignés, photos officielles des plats clairement signées par le restaurant, jamais de faux avis |
| Faux avis par un membre du personnel qui crée ses propres QR | Élevée | Chaque QR garde le nom de son créateur ; alerte sur les volumes anormaux |
| Fuite entre restaurants ou d'un signalement privé | Critique | Isolation dans la base et tests d'intrusion à chaque phase |
| Photos de personnes sans accord | Élevée | Case de consentement, contrôle avant publication, demande de retrait ouverte à tous. Cadre légal burkinabè à faire vérifier avant le pilote |
| Effets trop lourds sur Android modeste | Moyenne | Prototype jugé sur un vrai téléphone avant de généraliser |
| Coût des SMS de connexion | Moyenne | À chiffrer avant la phase 3 ; e-mail ou Google comme solution de départ |

### Concurrents
- **ThisDish** ([site](https://thisdish.co/)) : QR sur le reçu, note par plat, sans compte ni application. **Très proche de notre principe**, encore au stade de ses dix premiers restaurants.
- **dishula** ([site](https://dishula.com/restaurants)) : annonce plus de 16 000 plats et 350 restaurants, version payante à 49 $ par mois.

L'avis vérifié par plat n'est donc plus unique au monde. Ce qui peut nous distinguer : le site propre à chaque restaurant, la communauté Story Time, la fidélité, et une saisie qui ne demande ni caisse ni reçu informatisé. Je n'ai pas refait de recherche sur les acteurs locaux.
