import type {
  Attribution,
  Avis,
  Categorie,
  Client,
  Experience,
  Membre,
  Plat,
  PublicationStory,
  Recompense,
  Restaurant,
  Signalement,
  TransactionPoints,
} from "@/domain/types";

export type ProfilPublic = { nom: string; avatar: string | null };

/**
 * Seule porte d'accès aux données pour les écrans (règle d'architecture du plan) :
 * aucun écran n'importe les données fictives directement. Chaque méthode prend le slug
 * du restaurant et ne renvoie QUE ses données : c'est l'isolation multi-tenant (D-13),
 * qui sera vérifiée côté serveur et par la RLS quand une vraie base remplacera la démo.
 */
export interface DataSource {
  /** Aujourd'hui pour cette source (figé en démo, horloge réelle en production). */
  maintenant(): string;
  listerRestaurants(): Promise<Restaurant[]>;
  restaurant(slug: string): Promise<Restaurant | null>;
  categories(slug: string): Promise<Categorie[]>;
  plats(slug: string): Promise<Plat[]>;
  plat(slug: string, platSlug: string): Promise<Plat | null>;
  membres(slug: string): Promise<Membre[]>;
  experiences(slug: string): Promise<Experience[]>;
  /** Avis du restaurant. `publicSeulement` : uniquement ceux publiés (site public). */
  avis(slug: string, options?: { publicSeulement?: boolean }): Promise<Avis[]>;
  signalements(slug: string): Promise<Signalement[]>;
  story(slug: string, options?: { publicSeulement?: boolean }): Promise<PublicationStory[]>;
  transactions(slug: string): Promise<TransactionPoints[]>;
  recompenses(slug: string): Promise<Recompense[]>;
  attributions(slug: string): Promise<Attribution[]>;
  /** Clients ayant au moins une visite vérifiée dans CE restaurant (jamais toute la base). */
  clients(slug: string): Promise<Client[]>;
  /** Nom public d'un client, tel qu'il l'a choisi (jamais téléphone ni e-mail, D-05). */
  nomPublic(clientId: string): Promise<string | null>;
  /** Ce que le site public montre d'un client : son nom et son icône, rien d'autre (pas de page de profil). */
  profilPublic(clientId: string): Promise<ProfilPublic | null>;
}
