-- TablePulse : socle multi-restaurants.
-- Règle d'or : toute ligne liée à un restaurant porte restaurant_id, et les clés étrangères composées
-- (id, restaurant_id) rendent impossible le mélange de deux restaurants, même en cas d'erreur du code.

create schema if not exists prive;

-- ── Restaurants ────────────────────────────────────────────────────────────
create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 60),
  nom text not null check (length(nom) between 2 and 80),
  accroche text not null default '' check (length(accroche) <= 140),
  description text not null default '' check (length(description) <= 1200),
  photo text,
  quartier text not null default '',
  ville text not null,
  adresse text not null default '',
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  telephone text,
  whatsapp text,
  horaires jsonb not null default '[]',
  points_par_visite int not null default 10 check (points_par_visite between 1 and 1000),
  visites_regulier int not null default 5 check (visites_regulier >= 1),
  fenetre_jours int not null default 90 check (fenetre_jours >= 1),
  valide_le timestamptz,
  cree_le timestamptz not null default now(),
  -- Contenu d'exemple : s'efface d'un coup (delete ... where exemple) sans toucher aux vrais restaurants.
  exemple boolean not null default false
);

-- Le statut n'est jamais stocké : il se déduit des dates, donc aucune tâche automatique à surveiller.
create table public.abonnements (
  restaurant_id uuid primary key references public.restaurants on delete cascade,
  essai_debut timestamptz,
  essai_fin timestamptz,
  paye_jusquau timestamptz,
  suspendu_le timestamptz,
  note text,
  check (essai_fin > essai_debut)
);

create table public.administrateurs (user_id uuid primary key references auth.users on delete cascade);

-- Un seul compte gérant par restaurant (clé primaire), un seul restaurant par gérant (unique).
create table public.gerants (
  restaurant_id uuid primary key references public.restaurants on delete cascade,
  user_id uuid not null unique references auth.users on delete cascade
);

create table prive.compteurs (
  restaurant_id uuid primary key references public.restaurants on delete cascade,
  dernier_ticket int not null default 1000
);

-- ── Menu et prix ───────────────────────────────────────────────────────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  nom text not null check (length(nom) between 1 and 60),
  ordre int not null default 0,
  unique (id, restaurant_id)
);
create index on public.categories (restaurant_id, ordre);

create table public.plats (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  categorie_id uuid not null,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nom text not null check (length(nom) between 2 and 80),
  description text not null default '' check (length(description) <= 400),
  prix int not null check (prix between 0 and 1000000), -- FCFA, sans décimales
  photo text,
  credit jsonb,
  disponible boolean not null default true,
  retire_le timestamptz, -- retiré du menu : ses anciens avis restent lisibles
  cree_le timestamptz not null default now(),
  unique (restaurant_id, slug),
  unique (id, restaurant_id),
  foreign key (categorie_id, restaurant_id) references public.categories (id, restaurant_id)
);
create index on public.plats (categorie_id, restaurant_id);

-- ── Clients : une identité pour toute la plateforme ────────────────────────
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  nom_public text not null check (length(nom_public) between 2 and 40),
  avatar text,
  profil_visible boolean not null default true,
  cree_le timestamptz not null default now(),
  exemple boolean not null default false
);

-- Coordonnées à part : aucune page publique ne lit jamais cette table.
create table public.clients_prives (
  client_id uuid primary key references public.clients on delete cascade,
  user_id uuid unique references auth.users on delete cascade,
  prenom text,
  nom text,
  telephone text unique check (telephone ~ '^\+[0-9]{8,15}$'),
  telephone_verifie_le timestamptz,
  email text
);

-- Naît à la première expérience réelle. Sans consentement, le restaurant ne voit pas le numéro.
create table public.relations (
  restaurant_id uuid not null references public.restaurants on delete cascade,
  client_id uuid not null references public.clients on delete cascade,
  premiere_visite_le timestamptz not null default now(),
  contact_autorise_le timestamptz,
  primary key (restaurant_id, client_id)
);
create index on public.relations (client_id);

-- ── Expériences et QR ──────────────────────────────────────────────────────
create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  numero int not null,
  table_no text not null check (table_no ~ '^[A-Za-z0-9]{1,6}$'),
  couverts int not null check (couverts between 1 and 30),
  depense int check (depense >= 0),
  servie_le timestamptz not null default now(),
  expire_le timestamptz not null default now() + interval '5 hours',
  annulee_le timestamptz,
  -- Le QR porte un secret aléatoire ; la base n'en garde que l'empreinte.
  jeton_empreinte bytea unique,
  unique (restaurant_id, numero),
  unique (id, restaurant_id)
);
create index on public.experiences (restaurant_id, servie_le desc);

create table public.experience_plats (
  experience_id uuid not null,
  plat_id uuid not null,
  restaurant_id uuid not null,
  quantite int not null check (quantite between 1 and 99),
  primary key (experience_id, plat_id),
  foreign key (experience_id, restaurant_id) references public.experiences (id, restaurant_id) on delete cascade,
  foreign key (plat_id, restaurant_id) references public.plats (id, restaurant_id) on delete cascade
);
create index on public.experience_plats (plat_id, restaurant_id);
create index on public.experience_plats (restaurant_id);

create table public.experience_clients (
  experience_id uuid not null,
  client_id uuid not null references public.clients on delete cascade,
  restaurant_id uuid not null,
  primary key (experience_id, client_id),
  foreign key (experience_id, restaurant_id) references public.experiences (id, restaurant_id) on delete cascade
);
create index on public.experience_clients (client_id);
create index on public.experience_clients (restaurant_id);

-- ── Avis ───────────────────────────────────────────────────────────────────
create type public.moderation as enum ('publie', 'en_attente', 'retire');

create table public.avis (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  experience_id uuid not null,
  client_id uuid references public.clients on delete set null, -- compte supprimé : l'avis reste, sans nom
  pseudo text check (length(pseudo) <= 30),
  note_service smallint check (note_service between 1 and 5),
  note_accueil smallint check (note_accueil between 1 and 5),
  note_globale smallint check (note_globale between 1 and 5),
  recommande boolean,
  commentaire text check (length(commentaire) <= 600),
  moderation public.moderation not null default 'publie',
  retrait_motif text,
  nb_coeurs int not null default 0,
  cree_le timestamptz not null default now(),
  unique (experience_id, client_id),
  unique (id, restaurant_id),
  unique (id, experience_id),
  foreign key (experience_id, restaurant_id) references public.experiences (id, restaurant_id) on delete cascade
);
create index on public.avis (cree_le desc) where moderation = 'publie';
create index on public.avis (restaurant_id, cree_le desc);
create index on public.avis (client_id);

-- Double clé : le plat noté a forcément été servi pendant CETTE expérience.
create table public.avis_plats (
  avis_id uuid not null,
  experience_id uuid not null,
  plat_id uuid not null,
  note smallint check (note between 1 and 5),
  criteres jsonb not null default '{}',
  commentaire text check (length(commentaire) <= 600),
  primary key (avis_id, plat_id),
  foreign key (avis_id, experience_id) references public.avis (id, experience_id) on delete cascade,
  foreign key (experience_id, plat_id) references public.experience_plats (experience_id, plat_id) on delete cascade
);
create index on public.avis_plats (plat_id);
create index on public.avis_plats (experience_id, plat_id);

create table public.avis_photos (
  id uuid primary key default gen_random_uuid(),
  avis_id uuid not null,
  restaurant_id uuid not null,
  plat_id uuid references public.plats on delete set null,
  src text not null,
  largeur int not null check (largeur > 0),
  hauteur int not null check (hauteur > 0),
  moderation public.moderation not null default 'en_attente',
  foreign key (avis_id, restaurant_id) references public.avis (id, restaurant_id) on delete cascade
);
create index on public.avis_photos (avis_id, restaurant_id);
create index on public.avis_photos (restaurant_id) where moderation = 'en_attente';
create index on public.avis_photos (plat_id);

create table public.reponses (
  avis_id uuid primary key,
  restaurant_id uuid not null,
  texte text not null check (length(texte) between 2 and 600),
  cree_le timestamptz not null default now(),
  foreign key (avis_id, restaurant_id) references public.avis (id, restaurant_id) on delete cascade
);
create index on public.reponses (restaurant_id);

-- ── Story Time ─────────────────────────────────────────────────────────────
create table public.stories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  experience_id uuid not null,
  client_id uuid not null references public.clients on delete cascade,
  plat_id uuid references public.plats on delete set null,
  legende text not null check (length(legende) between 3 and 280),
  moderation public.moderation not null default 'en_attente',
  retrait_motif text,
  nb_coeurs int not null default 0,
  cree_le timestamptz not null default now(),
  unique (id, restaurant_id),
  foreign key (experience_id, client_id) references public.experience_clients (experience_id, client_id) on delete cascade,
  foreign key (experience_id, restaurant_id) references public.experiences (id, restaurant_id) on delete cascade
);
create index on public.stories (cree_le desc) where moderation = 'publie';
create index on public.stories (restaurant_id, cree_le desc);
create index on public.stories (client_id);
create index on public.stories (experience_id, client_id);
create index on public.stories (plat_id);

create table public.story_medias (
  story_id uuid not null references public.stories on delete cascade,
  position smallint not null check (position between 0 and 2),
  type text not null default 'photo' check (type in ('photo', 'video')),
  src text not null,
  largeur int not null check (largeur > 0),
  hauteur int not null check (hauteur > 0),
  primary key (story_id, position)
);

-- « auteur » : un client, ou l'identifiant anonyme d'un visiteur. Jamais lisible en public.
create table public.coeurs (
  cible_type text not null check (cible_type in ('avis', 'story')),
  cible_id uuid not null,
  auteur uuid not null,
  primary key (cible_type, cible_id, auteur)
);

-- ── Signalements et contestations ──────────────────────────────────────────
create table public.signalements_prives (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  experience_id uuid not null,
  client_id uuid references public.clients on delete set null,
  sujet text not null check (length(sujet) <= 60),
  message text not null check (length(message) between 5 and 1000),
  contact text check (length(contact) <= 80),
  statut text not null default 'nouveau' check (statut in ('nouveau', 'en_cours', 'traite')),
  suivi jsonb not null default '[]',
  cree_le timestamptz not null default now(),
  foreign key (experience_id, restaurant_id) references public.experiences (id, restaurant_id) on delete cascade
);
create index on public.signalements_prives (restaurant_id, cree_le desc);
create index on public.signalements_prives (experience_id, restaurant_id);
create index on public.signalements_prives (client_id);

-- File d'attente de TablePulse : contenu signalé, ou retrait contesté par son auteur.
create table public.moderations (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  cible_type text not null check (cible_type in ('avis', 'story')),
  cible_id uuid not null,
  origine text not null check (origine in ('visiteur', 'restaurant', 'auteur')),
  motif text not null check (length(motif) between 3 and 500),
  statut text not null default 'a_traiter' check (statut in ('a_traiter', 'conserve', 'retire')),
  cree_le timestamptz not null default now()
);
create index on public.moderations (statut, cree_le);
create index on public.moderations (restaurant_id);

-- ── Fidélité : un solde par client ET par restaurant ───────────────────────
create table public.points (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  client_id uuid not null,
  points int not null check (points <> 0),
  motif text not null check (motif in ('visite', 'recompense', 'ajustement')),
  detail text not null default '',
  experience_id uuid,
  cree_le timestamptz not null default now(),
  check (motif <> 'visite' or experience_id is not null),
  foreign key (restaurant_id, client_id) references public.relations (restaurant_id, client_id) on delete cascade,
  foreign key (experience_id, restaurant_id) references public.experiences (id, restaurant_id) on delete cascade
);
-- Une visite ne rapporte des points qu'une fois à la même personne.
create unique index points_une_fois_par_visite on public.points (experience_id, client_id) where motif = 'visite';
create index on public.points (restaurant_id, client_id);
create index on public.points (client_id);
create index on public.points (experience_id, restaurant_id);

create table public.recompenses (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  nom text not null check (length(nom) between 2 and 60),
  description text not null default '' check (length(description) <= 200),
  points int not null check (points >= 0),
  actif boolean not null default true,
  unique (id, restaurant_id)
);
create index on public.recompenses (restaurant_id);

create table public.attributions (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  client_id uuid not null,
  recompense_id uuid not null,
  motif text not null default '',
  code text not null,
  attribuee_le timestamptz not null default now(),
  utilisee_le timestamptz,
  unique (restaurant_id, code),
  foreign key (restaurant_id, client_id) references public.relations (restaurant_id, client_id) on delete cascade,
  foreign key (recompense_id, restaurant_id) references public.recompenses (id, restaurant_id) on delete cascade
);
create index on public.attributions (restaurant_id, client_id);
create index on public.attributions (client_id);
create index on public.attributions (recompense_id, restaurant_id);

-- ── Journal : en ajout seul ────────────────────────────────────────────────
create table public.journal (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  user_id uuid,
  action text not null,
  detail text not null default '',
  cree_le timestamptz not null default now()
);
create index on public.journal (restaurant_id, cree_le desc);
