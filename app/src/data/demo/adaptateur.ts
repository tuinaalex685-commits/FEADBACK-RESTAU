import type { DataSource } from "@/data/source";
import type { Id } from "@/domain/types";
import {
  AUJOURDHUI_DEMO,
  attributionsDemo,
  avisDemo,
  clientsDemo,
  experiencesDemo,
  membresDemo,
  recompensesDemo,
  signalementsDemo,
  storyDemo,
  transactionsDemo,
} from "./generateur";
import { categoriesDemo, platsRestaurants, restaurantsDemo } from "./restaurants";

/**
 * Adaptateur de démonstration : lit les données fictives en mémoire.
 * Chaque méthode résout d'abord le slug en identifiant, puis filtre STRICTEMENT par restaurantId.
 * Un slug inconnu renvoie des listes vides, jamais les données d'un autre restaurant.
 * Les objets renvoyés sont des copies : un écran ne peut pas modifier la source par erreur.
 */
const copie = <T,>(x: T): T => structuredClone(x);

function idDe(slug: string): Id | null {
  return restaurantsDemo.find((r) => r.slug === slug)?.id ?? null;
}

function duRestaurant<T extends { restaurantId: Id }>(liste: T[], slug: string): T[] {
  const id = idDe(slug);
  return id ? copie(liste.filter((x) => x.restaurantId === id)) : [];
}

export const sourceDemo: DataSource = {
  maintenant: () => AUJOURDHUI_DEMO,
  listerRestaurants: async () => copie(restaurantsDemo),
  restaurant: async (slug) => copie(restaurantsDemo.find((r) => r.slug === slug) ?? null),
  categories: async (slug) => duRestaurant(categoriesDemo, slug).sort((a, b) => a.ordre - b.ordre),
  plats: async (slug) => duRestaurant(platsRestaurants, slug),
  plat: async (slug, platSlug) => duRestaurant(platsRestaurants, slug).find((p) => p.slug === platSlug) ?? null,
  membres: async (slug) => duRestaurant(membresDemo, slug),
  experiences: async (slug) => duRestaurant(experiencesDemo, slug),
  avis: async (slug, o) => duRestaurant(avisDemo, slug).filter((a) => !o?.publicSeulement || a.moderation === "publie"),
  signalements: async (slug) => duRestaurant(signalementsDemo, slug),
  story: async (slug, o) => duRestaurant(storyDemo, slug).filter((s) => !o?.publicSeulement || s.moderation === "publie"),
  transactions: async (slug) => duRestaurant(transactionsDemo, slug),
  recompenses: async (slug) => duRestaurant(recompensesDemo, slug),
  attributions: async (slug) => duRestaurant(attributionsDemo, slug),
  clients: async (slug) => {
    const ids = new Set(duRestaurant(experiencesDemo, slug).map((e) => e.clientId).filter(Boolean));
    return copie(clientsDemo.filter((c) => ids.has(c.id)));
  },
  nomPublic: async (clientId) => clientsDemo.find((c) => c.id === clientId)?.nomAffichage ?? null,
  profilPublic: async (clientId) => {
    const c = clientsDemo.find((x) => x.id === clientId);
    return c ? { nom: c.nomAffichage, avatar: c.avatar } : null;
  },
};
