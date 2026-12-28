import type { Attribution, Avis, Client, Experience, Note, NotePlat, PublicationStory, Signalement, TransactionPoints } from "@/domain/types";
import type { Installation } from "@/installation/type";
import type { Etat } from "@/magasin/type";
import { GENS, srcGens } from "./gens";
import { BONS, famille, MAISON_BONS, MAISON_MITIGES, MITIGES, REPONSES, SIGNALEMENTS } from "./textes";

/** Date utilisée au moment où le site est construit ; le navigateur recale ensuite sur le vrai jour. */
export const DATE_CONSTRUCTION = "2026-12-28T18:00:00.000Z";
const JOUR = 86_400_000;
const NB_JOURS = 183;

/** mulberry32 : générateur reproductible (jamais pour de la sécurité). */
function graine(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PRENOMS = ["Awa", "Issouf", "Mariam", "Boukary", "Salimata", "Ousmane", "Aminata", "Hamidou", "Fatimata", "Rasmané", "Aïcha", "Moussa", "Solange", "Abdoulaye", "Rokia", "Seydou", "Edwige", "Adama", "Nafissatou", "Wendkouni", "Estelle", "Idrissa", "Honorine", "Souleymane", "Alizèta", "Florent", "Djénéba", "Karim", "Viviane", "Yacouba"];
const INITIALES = ["K.", "T.", "O.", "S.", "Z.", "C.", "D.", "B.", "N.", "Y."];

/** Qualité « réelle » d'une famille de plats : donne des écarts crédibles entre les plats. */
const QUALITE: Partial<Record<ReturnType<typeof famille>, number>> = { poulet: 4.6, pintade: 4.5, ragout: 4.2, feuille: 2.9, gonre: 3.5, beignet: 4.1 };

/**
 * Six mois d'historique fictif, toujours identiques d'un chargement à l'autre :
 * seules les dates suivent `maintenant`.
 */
export function etatInitial(inst: Installation, maintenant: string): Etat {
  const alea = graine(20261228);
  const entre = (min: number, max: number) => Math.floor(alea() * (max - min + 1)) + min;
  const choisir = <T,>(l: readonly T[]) => l[Math.floor(alea() * l.length)];
  const vrai = (p: number) => alea() < p;
  const borne = (n: number) => Math.min(5, Math.max(1, Math.round(n))) as Note;
  /** Tire sans répéter tant que la liste n'est pas épuisée : le fil ne radote pas. */
  const restes = new Map<readonly string[], string[]>();
  const tirer = (l: readonly string[]) => {
    let r = restes.get(l);
    if (!r?.length) {
      // Mélange de Fisher-Yates : un tri à comparateur aléatoire varie d'un navigateur à l'autre.
      r = [...l];
      for (let i = r.length - 1; i > 0; i--) {
        const k = Math.floor(alea() * (i + 1));
        [r[i], r[k]] = [r[k], r[i]];
      }
      restes.set(l, r);
    }
    return r.pop()!;
  };

  const t0 = Date.parse(maintenant);
  const minuit = Math.floor(t0 / JOUR) * JOUR;
  const iso = (t: number) => new Date(t).toISOString();

  const clients: Client[] = PRENOMS.map((p, i) => ({
    id: `cl-${i + 1}`,
    nomAffichage: `${p} ${INITIALES[(i * 7) % INITIALES.length]}`,
    avatar: null,
    telephone: `+226 00 00 ${String(10 + i)} ${String(90 - i)}`,
    profilVisible: i % 9 !== 4,
    creeLe: iso(t0 - entre(60, 300) * JOUR),
  }));
  const habitues = clients.slice(0, 8).map((c) => c.id);
  const aimeurs = [...clients.map((c) => c.id), ...Array.from({ length: 60 }, (_, i) => `v-${i}`)];
  const likes = (auteur: string | null, chaleur: number) => aimeurs.filter((id) => id !== auteur && alea() < chaleur);

  const membres = inst.equipe.map((m, i) => ({ id: `m-${i + 1}`, nom: m.nom, role: m.role, actif: true }));
  const serveurs = membres.filter((m) => m.role === "serveur");
  const repondeur = membres.find((m) => m.role === "responsable")!;

  const servis = inst.plats.filter((p) => p.disponible);
  const cuisine = servis.filter((p) => p.categorieId !== "boissons");
  const boissons = servis.filter((p) => p.categorieId === "boissons");

  const experiences: Experience[] = [];
  const avis: Avis[] = [];
  const story: PublicationStory[] = [];
  const signalements: Signalement[] = [];
  const transactions: TransactionPoints[] = [];
  let numero = 1000;

  for (let j = NB_JOURS; j >= 0; j--) {
    const services = entre(1, 2) + (j < 70 ? 1 : 0) + (j < 14 ? 1 : 0);
    const heures = Array.from({ length: services }, () => (vrai(0.45) ? entre(12, 14) : entre(19, 22)) * 60 + entre(0, 59)).sort((a, b) => a - b);
    for (const minutes of heures) {
      // Aujourd'hui : seulement des services déjà passés.
      const servie = minuit - j * JOUR + minutes * 60_000;
      if (servie > t0 - 40 * 60_000) continue;
      numero++;
      const id = `e-${numero}`;
      const lignes = new Map<string, number>();
      for (let k = entre(1, 3); k > 0; k--) lignes.set(choisir(cuisine).id, entre(1, 2));
      if (vrai(0.75)) lignes.set(choisir(boissons).id, entre(1, 3));
      const lignesTab = [...lignes].map(([platId, quantite]) => ({ platId, quantite }));
      const couverts = Math.min(8, Math.max(1, lignesTab.reduce((n, l) => n + l.quantite, 0) - entre(0, 2)));
      const clientId = vrai(0.66) ? (vrai(0.5) ? choisir(habitues) : choisir(clients).id) : null;
      experiences.push({
        id, numero, table: String(entre(1, 16)), couverts, serveurId: choisir(serveurs).id, servieLe: iso(servie), lignes: lignesTab,
        depense: inst.saisitDepense ? lignesTab.reduce((t, l) => t + inst.plats.find((p) => p.id === l.platId)!.prix * l.quantite, 0) : null,
        clientIds: clientId ? [clientId] : [], annulee: false,
      });
      if (clientId) transactions.push({ id: `tx-${id}`, clientId, points: inst.restaurant.fidelite.pointsParVisite, motif: "visite", detail: `Visite n° ${numero}`, le: iso(servie) });

      const sansCompte = !clientId && vrai(0.25);
      if (sansCompte || (clientId && vrai(0.6))) {
        const notesPlats: NotePlat[] = lignesTab.map((l) => {
          const f = famille(l.platId);
          const note = vrai(0.07) ? null : borne((QUALITE[f] ?? 4) + (alea() - 0.5) * 1.8);
          return { platId: l.platId, note, criteres: note ? { gout: note, temperature: borne(note + (alea() - 0.6) * 1.5) } : {}, commentaire: null };
        });
        const principal = notesPlats[0];
        const service = borne(4.1 + (alea() - 0.5) * 2.4);
        const globale = borne((service + (principal.note ?? 4) * 2) / 3 + (alea() - 0.5) * 0.8);
        const content = (principal.note ?? 4) >= 4;
        const f = famille(principal.platId);
        const phrase = [tirer((content ? BONS : MITIGES)[f]), vrai(0.45) ? tirer(content ? MAISON_BONS : MAISON_MITIGES) : ""].filter(Boolean).join(" ");
        const photographies = notesPlats.map((n) => inst.plats.find((p) => p.id === n.platId)!).filter((p) => p.photo);
        const creeLe = Math.min(servie + entre(25, 150) * 60_000, t0 - entre(2, 20) * 60_000);
        const recent = t0 - servie < 2 * JOUR;
        avis.push({
          id: `a-${numero}`, experienceId: id, clientId, pseudo: null, notesPlats,
          noteService: service, noteAccueil: vrai(0.85) ? borne(4.2 + (alea() - 0.5) * 2) : null, noteGlobale: globale,
          recommande: vrai(0.9) ? globale >= 3 : null,
          commentaire: vrai(0.88) ? phrase : null,
          photos: vrai(0.42) ? photographies.slice(0, vrai(0.4) ? 2 : 1).map((p) => ({ src: p.photo!, platId: p.id, statut: recent && vrai(0.4) ? ("en_attente" as const) : ("publie" as const) })) : [],
          creeLe: iso(creeLe), moderation: "publie", retrait: null,
          reponse: vrai(content ? 0.14 : 0.4) ? { texte: content ? choisir([REPONSES[0], REPONSES[2]]) : choisir([REPONSES[1], REPONSES[3]]), membreId: repondeur.id, le: iso(Math.min(creeLe + entre(2, 20) * 3_600_000, t0 - 60_000)) } : null,
          likes: likes(clientId, content ? 0.05 + alea() * 0.3 : 0.05 + alea() * 0.1),
        });
      }

      if (vrai(0.045)) {
        const age = (t0 - servie) / JOUR;
        const s = choisir(SIGNALEMENTS);
        signalements.push({
          id: `s-${numero}`, experienceId: id, clientId: vrai(0.5) ? clientId : null, ...s, contact: vrai(0.5) ? "+226 00 00 00 00" : null,
          creeLe: iso(Math.min(servie + entre(15, 90) * 60_000, t0 - 60_000)), statut: age < 12 ? "nouveau" : age < 30 ? "en_cours" : "traite",
          suivi: age < 12 ? [] : [{ texte: "Client rappelé, excuses présentées.", membreId: repondeur.id, le: iso(servie + JOUR) }],
        });
      }
    }
  }

  // Story Time : une photo de personne = une publication, rattachée à une vraie visite de ce client.
  GENS.forEach((g, i) => {
    const c = clients.find((x) => x.nomAffichage.startsWith(`${g.prenom} `))!;
    const visites = experiences.filter((x) => x.clientIds.includes(c.id));
    const v = visites[visites.length - 1 - (i % 2)] ?? visites[0];
    if (!v) return;
    const plat = v.lignes.find((l) => boissons.every((b) => b.id !== l.platId));
    story.push({
      id: `st-${g.id}`, clientId: c.id, experienceId: v.id, platId: plat?.platId ?? null, photos: [srcGens(g.id)], legende: g.legende,
      creeLe: iso(Math.min(Date.parse(v.servieLe) + entre(10, 90) * 60_000, t0 - 60_000)), moderation: g.enAttente ? "en_attente" : "publie", retrait: null, likes: likes(c.id, 0.15 + alea() * 0.45),
    });
  });
  story.sort((a, b) => b.creeLe.localeCompare(a.creeLe));

  const attributions: Attribution[] = habitues.slice(0, 6).map((clientId, i) => {
    const r = inst.recompenses[i % Math.min(2, inst.recompenses.length)];
    const le = t0 - entre(4, 80) * JOUR;
    const utilisee = i % 3 !== 0;
    transactions.push({ id: `tx-at-${i}`, clientId, points: -r.points, motif: "utilisation_recompense", detail: r.nom, le: iso(le) });
    return {
      id: `at-${i}`, clientId, recompenseId: r.id, code: `${"KTMRVB"[i]}${entre(100, 999)}`, motif: ["Client fidèle depuis plusieurs mois", "Anniversaire", "Merci pour ses photos"][i % 3],
      attribueLe: iso(le), utiliseLe: utilisee ? iso(le + entre(1, 3) * JOUR) : null, statut: utilisee ? "utilisee" : "attribuee",
    };
  });

  const publies = avis.filter((a) => a.commentaire);
  return {
    version: 1,
    restaurant: inst.restaurant, categories: inst.categories, plats: inst.plats, membres, clients, experiences, avis, story, signalements, transactions, attributions,
    recompenses: inst.recompenses,
    signalementsContenu: [{ id: "sc-1", cible: { type: "avis", id: publies[publies.length - 6].id }, motif: "Contenu sans rapport avec le repas", le: iso(t0 - 5 * 3_600_000), statut: "a_traiter" }],
    journal: [
      { id: "j-1", le: iso(t0 - 26 * 3_600_000), membreId: repondeur.id, action: "Réponse publiée", detail: "Avis d’un client de la table 4" },
      { id: "j-2", le: iso(t0 - 3 * JOUR), membreId: membres[0].id, action: "Prix modifié", detail: `${cuisine[0].nom} : ${cuisine[0].prix - 500} → ${cuisine[0].prix} FCFA` },
    ],
    session: { clientId: null, membreId: null }, mesAvis: [], prochainNumero: numero + 1,
  };
}
