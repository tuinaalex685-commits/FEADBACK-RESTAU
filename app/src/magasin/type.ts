import type { Attribution, Avis, Categorie, Client, Experience, Id, LigneJournal, Membre, Plat, PublicationStory, Recompense, Restaurant, Signalement, SignalementContenu, TransactionPoints } from "@/domain/types";

/** Toutes les données de l'application. Dans cette version, elles vivent dans le navigateur. */
export type Etat = {
  version: 1;
  restaurant: Restaurant;
  categories: Categorie[];
  plats: Plat[];
  membres: Membre[];
  clients: Client[];
  experiences: Experience[];
  avis: Avis[];
  story: PublicationStory[];
  signalements: Signalement[];
  signalementsContenu: SignalementContenu[];
  transactions: TransactionPoints[];
  recompenses: Recompense[];
  attributions: Attribution[];
  journal: LigneJournal[];
  session: { clientId: Id | null; membreId: Id | null };
  /** Avis envoyés depuis cet appareil : permet de les relier à un compte créé ensuite. */
  mesAvis: Id[];
  /** Cadeaux dont le client a déjà ouvert le canari. */
  cadeauxOuverts?: Id[];
  prochainNumero: number;
};
