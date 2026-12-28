import type {
  Attribution,
  Avis,
  Client,
  Critere,
  Experience,
  Membre,
  Note,
  NotePlat,
  Plat,
  PublicationStory,
  Recompense,
  Signalement,
  TransactionPoints,
} from "@/domain/types";
import { platsRestaurants, restaurantsDemo } from "./restaurants";

/**
 * Historique de démonstration sur 6 mois, généré de façon DÉTERMINISTE (graine fixe) :
 * les mêmes chiffres à chaque chargement, donc des tests et des captures stables.
 * Tout est fictif. La date « aujourd'hui » de la démo est figée.
 */
export const AUJOURDHUI_DEMO = "2026-12-28T12:00:00.000Z";
const JOUR = 86_400_000;
const DEBUT = Date.parse(AUJOURDHUI_DEMO) - 183 * JOUR;

function graine(seed: number) {
  // mulberry32 : petit générateur pseudo-aléatoire reproductible (pas pour la sécurité).
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const alea = graine(20261228);
const entre = (min: number, max: number) => Math.floor(alea() * (max - min + 1)) + min;
const choisir = <T,>(liste: readonly T[]) => liste[Math.floor(alea() * liste.length)];
const vrai = (proba: number) => alea() < proba;
const borne = (n: number) => Math.min(5, Math.max(1, Math.round(n))) as Note;
const num = (n: number, w = 4) => String(n).padStart(w, "0");

const PRENOMS = ["Awa", "Issouf", "Mariam", "Boukary", "Salimata", "Ousmane", "Aminata", "Hamidou", "Fatimata", "Rasmané", "Aïcha", "Moussa", "Clarisse", "Abdoulaye", "Rokia", "Seydou", "Edwige", "Adama", "Nafissatou", "Wendkouni"];
const INITIALES = ["K.", "T.", "O.", "S.", "Z.", "C.", "D.", "B.", "N.", "Y."];

export const clientsDemo: Client[] = Array.from({ length: 40 }, (_, i) => ({
  id: `cl-${num(i + 1, 2)}`,
  nomAffichage: `${PRENOMS[i % PRENOMS.length]} ${INITIALES[(i * 7) % INITIALES.length]}`,
  avatar: null,
  creeLe: new Date(DEBUT - entre(0, 120) * JOUR).toISOString(),
}));

/**
 * J'aime des commentaires : tirés avec un générateur À PART (graine propre à chaque avis),
 * pour ne pas décaler la séquence principale et garder le reste de la démo identique.
 */
function likesAvis(avisId: string, auteurId: string, chaleur: number): string[] {
  let h = 2166136261;
  for (const c of avisId) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const local = graine(h >>> 0);
  return clientsDemo.filter((c) => c.id !== auteurId && local() < chaleur).map((c) => c.id);
}

export const membresDemo: Membre[] = restaurantsDemo.flatMap((r, ri) => [
  { id: `m-${ri}-1`, restaurantId: r.id, nom: ri ? "Bintou S." : "Lassané O.", role: "proprietaire" as const },
  { id: `m-${ri}-2`, restaurantId: r.id, nom: ri ? "Yacouba K." : "Pauline Z.", role: "responsable" as const },
  { id: `m-${ri}-3`, restaurantId: r.id, nom: ri ? "Mamadou" : "Issa", role: "serveur" as const },
  { id: `m-${ri}-4`, restaurantId: r.id, nom: ri ? "Odile" : "Kadi", role: "serveur" as const },
  { id: `m-${ri}-5`, restaurantId: r.id, nom: ri ? "Ali" : "Gérard", role: "serveur" as const },
]);

/** Qualité « réelle » de chaque plat dans la démo : rend les classements crédibles et contrastés. */
const QUALITE: Record<string, number> = {
  "p-v-poulet-braise": 4.6,
  "p-v-pintade-dolo": 4.5,
  "p-v-riz-sauce-feuille-poisson": 2.8,
  "p-v-gonre-viande": 3.4,
  "p-t-riz-gras": 4.4,
  "p-t-poisson": 4.5,
  "p-t-soupe": 3.0,
  "p-t-benga": 3.6,
};

const POSITIFS = ["Bien relevé, comme il faut.", "Portion généreuse.", "Servi bien chaud.", "La sauce est excellente.", "Viande tendre.", "On sent le charbon de bois, parfait."];
const NEGATIFS = ["Un peu trop salé ce jour-là.", "Arrivé tiède.", "Portion plus petite que d'habitude.", "Trop d'huile à mon goût.", "Il manquait du piment."];
const COMMENTAIRES_BONS = ["Très bonne soirée, on reviendra.", "Service rapide et souriant.", "La cour est agréable le soir.", "Bon rapport qualité-prix.", "Accueil chaleureux, merci à l'équipe."];
const COMMENTAIRES_MOYENS = ["Bon repas mais longue attente.", "Le plat était bon, le service un peu lent.", "Musique un peu forte."];
const SIGNALEMENTS = ["Nous avons attendu plus de 45 minutes pour être servis.", "La table n'était pas propre à notre arrivée.", "Erreur dans les plats apportés, corrigée mais avec du retard.", "Le serveur a été désagréable avec mon ami.", "Plat trop salé, je n'ai pas pu le finir."];
const LEGENDES = ["Le repas du dimanche.", "Entre collègues à midi.", "Anniversaire de ma sœur.", "Sous les manguiers.", "Première fois ici, pas la dernière.", "Le plat du jour."];
const CRITERES: Critere[] = ["gout", "presentation", "quantite", "temperature", "fraicheur", "rapportQualitePrix"];

/** Clients habitués de chaque restaurant : ils reviennent souvent (fidélité visible dans les stats). */
const HABITUES: Record<string, string[]> = {
  "r-verger": ["cl-01", "cl-02", "cl-03", "cl-04", "cl-05", "cl-06", "cl-07", "cl-08"],
  "r-terrasse": ["cl-09", "cl-10", "cl-11", "cl-12", "cl-13", "cl-14", "cl-03"],
};

export const experiencesDemo: Experience[] = [];
export const avisDemo: Avis[] = [];
export const signalementsDemo: Signalement[] = [];
export const storyDemo: PublicationStory[] = [];
export const transactionsDemo: TransactionPoints[] = [];

for (const r of restaurantsDemo) {
  const plats = platsRestaurants.filter((p) => p.restaurantId === r.id && p.disponible);
  const nourriture = plats.filter((p) => !p.categorieId.includes("boissons"));
  const boissons = plats.filter((p) => p.categorieId.includes("boissons"));
  const serveurs = membresDemo.filter((m) => m.restaurantId === r.id && m.role === "serveur");
  // Le Verger saisit les dépenses ; La Terrasse non : son indicateur de valeur reste « indisponible » (D-10).
  const saisitDepenses = r.id === "r-verger";
  const prefixe = r.id === "r-verger" ? "v" : "t";
  let n = 0;

  for (let jour = 0; jour < 183; jour++) {
    const fermeture = r.horaires.find((h) => h.jour === new Date(DEBUT + jour * JOUR).getUTCDay());
    if (!fermeture || "ferme" in fermeture) continue;
    // La fréquentation augmente doucement sur les 6 mois.
    const services = entre(1, 2) + (jour > 120 ? 1 : 0);
    for (let s = 0; s < services; s++) {
      n++;
      const heure = vrai(0.5) ? entre(12, 14) : entre(19, 22);
      const servieLe = new Date(DEBUT + jour * JOUR + heure * 3_600_000 + entre(0, 59) * 60_000).toISOString();
      const lignes = new Map<string, number>();
      const nbPlats = entre(1, 3);
      for (let k = 0; k < nbPlats; k++) {
        const p = choisir(nourriture);
        lignes.set(p.id, (lignes.get(p.id) ?? 0) + entre(1, 2));
      }
      if (vrai(0.7)) lignes.set(choisir(boissons).id, entre(1, 4));
      const scanne = vrai(0.62);
      const clientId = scanne ? (vrai(0.55) ? choisir(HABITUES[r.id]) : choisir(clientsDemo).id) : null;
      const lignesTab = [...lignes].map(([platId, quantite]) => ({ platId, quantite }));
      const depense = saisitDepenses ? lignesTab.reduce((t, l) => t + (plats.find((p) => p.id === l.platId)?.prix ?? 0) * l.quantite, 0) : null;
      const exp: Experience = {
        id: `e-${prefixe}-${num(n)}`,
        restaurantId: r.id,
        table: String(entre(1, 14)),
        serveurId: choisir(serveurs).id,
        servieLe,
        lignes: lignesTab,
        depense,
        clientId,
      };
      experiencesDemo.push(exp);
      const t0 = Date.parse(servieLe);
      const recent = Date.parse(AUJOURDHUI_DEMO) - t0 < 2 * JOUR;

      if (clientId) {
        transactionsDemo.push({ id: `tx-${exp.id}-v`, restaurantId: r.id, clientId, points: r.fidelite.pointsParVisite, motif: "visite", statut: recent ? "en_attente" : "valide", le: servieLe });
      }

      // Avis public : seulement avec un compte (D-05), environ un client identifié sur deux.
      if (clientId && vrai(0.55)) {
        const service = borne(4.1 + (alea() - 0.5) * 2.6);
        const notesPlats: NotePlat[] = lignesTab
          .filter((l) => !l.platId.includes("bissap") && vrai(0.85))
          .map((l) => {
            const q = QUALITE[l.platId] ?? 4.0;
            const note = vrai(0.08) ? null : borne(q + (alea() - 0.5) * 1.8);
            const criteres: NotePlat["criteres"] = {};
            for (const c of CRITERES) if (vrai(0.35)) criteres[c] = borne((note ?? q) + (alea() - 0.5) * 1.2);
            const commentaire = vrai(0.4) ? ((note ?? 3) >= 4 ? choisir(POSITIFS) : choisir(NEGATIFS)) : null;
            return { platId: l.platId, note, criteres, commentaire };
          });
        if (notesPlats.length > 0) {
          const globale = borne((service + (notesPlats[0].note ?? 4)) / 2 + (alea() - 0.5));
          const avis: Avis = {
            id: `a-${exp.id}`,
            restaurantId: r.id,
            experienceId: exp.id,
            clientId,
            notesPlats,
            noteService: vrai(0.92) ? service : null,
            noteAccueil: vrai(0.85) ? borne(4.2 + (alea() - 0.5) * 2) : null,
            noteGlobale: globale,
            recommande: vrai(0.9) ? globale >= 3 : null,
            commentaire: vrai(0.6) ? (globale >= 4 ? choisir(COMMENTAIRES_BONS) : choisir(COMMENTAIRES_MOYENS)) : null,
            creeLe: new Date(t0 + entre(20, 240) * 60_000).toISOString(),
            moderation: recent && vrai(0.5) ? "en_attente" : vrai(0.01) ? "retire" : "publie",
            likes: [],
          };
          // Un commentaire chaleureux attire plus de cœurs qu'un commentaire mitigé.
          avis.likes = likesAvis(avis.id, clientId, globale >= 4 ? 0.22 : 0.08);
          avisDemo.push(avis);

          // Photo jointe à l'avis (source a de D-28).
          const platPhoto = notesPlats.map((np) => plats.find((p) => p.id === np.platId)).find((p): p is Plat => !!p?.photo);
          if (platPhoto && vrai(0.3)) storyDemo.push(publication(r.id, exp.id, clientId, avis.id, platPhoto, avis.creeLe));
        }
      } else if (clientId && vrai(0.08)) {
        // Photo publiée seule, sans avis rédigé (source b de D-28).
        const platPhoto = lignesTab.map((l) => plats.find((p) => p.id === l.platId)).find((p): p is Plat => !!p?.photo);
        if (platPhoto) storyDemo.push(publication(r.id, exp.id, clientId, null, platPhoto, new Date(t0 + entre(10, 200) * 60_000).toISOString()));
      }

      // Signalement privé : possible sans compte (D-05).
      if (vrai(0.05)) {
        const age = (Date.parse(AUJOURDHUI_DEMO) - t0) / JOUR;
        signalementsDemo.push({
          id: `s-${exp.id}`,
          restaurantId: r.id,
          experienceId: exp.id,
          clientId: vrai(0.5) ? clientId : null,
          message: choisir(SIGNALEMENTS),
          contact: vrai(0.4) ? "+226 00 00 00 00 (fictif)" : null,
          creeLe: new Date(t0 + entre(15, 180) * 60_000).toISOString(),
          statut: age < 7 ? "nouveau" : age < 20 ? "en_cours" : "traite",
        });
      }
    }
  }
}

function publication(restaurantId: string, experienceId: string, clientId: string, avisId: string | null, plat: Plat, creeLe: string): PublicationStory {
  const likes = clientsDemo.filter(() => vrai(0.12)).map((c) => c.id).filter((id) => id !== clientId);
  return {
    id: `st-${experienceId}`,
    restaurantId,
    clientId,
    experienceId,
    avisId,
    platId: plat.id,
    photo: plat.photo!,
    legende: choisir(LEGENDES),
    creeLe,
    moderation: vrai(0.06) ? "en_attente" : "publie",
    likes,
  };
}

export const recompensesDemo: Recompense[] = [
  { id: "rc-v-1", restaurantId: "r-verger", nom: "Dolo offert", description: "Une calebasse de dolo offerte au prochain repas.", actif: true },
  { id: "rc-v-2", restaurantId: "r-verger", nom: "Dessert offert", description: "Galettes de mil offertes pour la table.", actif: true },
  { id: "rc-v-3", restaurantId: "r-verger", nom: "Soirée grillades VIP", description: "Table réservée et poulet braisé offert.", actif: true },
  { id: "rc-t-1", restaurantId: "r-terrasse", nom: "Jus offert", description: "Un jus pressé au choix.", actif: true },
  { id: "rc-t-2", restaurantId: "r-terrasse", nom: "-10 % sur l'addition", description: "Réduction sur un repas, hors boissons.", actif: true },
];

/** Attributions décidées par les responsables (D-09), surtout aux habitués. */
export const attributionsDemo: Attribution[] = restaurantsDemo.flatMap((r) => {
  const rec = recompensesDemo.filter((x) => x.restaurantId === r.id);
  return Array.from({ length: 10 }, (_, i) => {
    const attribueLe = new Date(DEBUT + entre(20, 175) * JOUR).toISOString();
    const utilisee = vrai(0.6) && Date.parse(attribueLe) < Date.parse(AUJOURDHUI_DEMO) - 5 * JOUR;
    return {
      id: `at-${r.id}-${num(i + 1, 2)}`,
      restaurantId: r.id,
      clientId: choisir(HABITUES[r.id]),
      recompenseId: choisir(rec).id,
      motif: choisir(["Client fidèle depuis plusieurs mois", "Anniversaire", "Geste après un signalement traité", "Remerciement pour ses avis"]),
      attribueLe,
      utiliseLe: utilisee
        ? new Date(Math.min(Date.parse(attribueLe) + entre(2, 20) * JOUR, Date.parse(AUJOURDHUI_DEMO) - JOUR)).toISOString()
        : null,
      statut: utilisee ? ("utilisee" as const) : ("attribuee" as const),
    };
  });
});
