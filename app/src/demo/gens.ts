/** Photos de personnes à table (licence Pexels, usage libre). À remplacer par les vraies photos des clients, avec leur accord. */
type PhotoGens = { id: string; l: number; h: number; prenom: string; legende: string; enAttente?: boolean };

export const GENS: PhotoGens[] = [
  { id: "31412505", l: 1100, h: 1650, prenom: "Mariam", legende: "Le selfie d’abord, la fourchette ensuite." },
  { id: "33523254", l: 1100, h: 733, prenom: "Awa", legende: "Deux amies, un seul plat commandé au départ." },
  { id: "37394262", l: 1100, h: 1595, prenom: "Ousmane", legende: "Après la cérémonie, tout le monde à table." },
  { id: "6210508", l: 1100, h: 734, prenom: "Boukary", legende: "Assis par terre, comme à la maison." },
  { id: "28732879", l: 1100, h: 1650, prenom: "Aminata", legende: "Première fois ici, pas la dernière." },
  { id: "24589438", l: 1100, h: 819, prenom: "Fatimata", legende: "Bien chaud, et servi avec le sourire." },
  { id: "31412508", l: 1100, h: 1650, prenom: "Rokia", legende: "À trois, on goûte à tout." },
  { id: "8556342", l: 1100, h: 733, prenom: "Hamidou", legende: "La bande est au complet, on peut commander." },
  { id: "4046762", l: 1100, h: 1648, prenom: "Aïcha", legende: "Notre table préférée, et notre photo ratée préférée." },
  { id: "1706017", l: 1100, h: 736, prenom: "Salimata", legende: "Pause de midi. On a oublié l’heure." },
  { id: "36354413", l: 1100, h: 1606, prenom: "Seydou", legende: "Celui-là, je l’ai emporté." },
  { id: "17599352", l: 1100, h: 733, prenom: "Solange", legende: "Soirée entre copines, on a tout partagé." },
  { id: "29801753", l: 1100, h: 734, prenom: "Moussa", legende: "Une assiette à l’ombre, le téléphone attendra." },
  { id: "27177285", l: 1100, h: 733, prenom: "Edwige", legende: "On a pris la photo avant. Après, il ne restait rien." },
  { id: "6210496", l: 1100, h: 1289, prenom: "Issouf", legende: "On avait dit juste un petit plat.", enAttente: true },
];
export const srcGens = (id: string) => `/demo/gens/${id}.jpg`;

/** Proportions connues des photos ; une photo envoyée par un client est recadrée en 4/5. */
export function proportions(src: string): number {
  const g = GENS.find((x) => src === srcGens(x.id));
  return g ? g.l / g.h : 0.8;
}
