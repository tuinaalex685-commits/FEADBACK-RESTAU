/** Textes FICTIFS de la démonstration, rangés par famille de plat. */
export type Famille = "poulet" | "pintade" | "ragout" | "arachide" | "feuille" | "to" | "gonre" | "beignet" | "galette" | "boisson" | "autre";

export function famille(platId: string): Famille {
  if (platId.startsWith("poulet")) return "poulet";
  if (platId.startsWith("pintade")) return "pintade";
  if (platId.startsWith("ragout")) return "ragout";
  if (platId.includes("arachide")) return "arachide";
  if (platId.includes("feuille")) return "feuille";
  if (platId.startsWith("to-")) return "to";
  if (platId.startsWith("gonre")) return "gonre";
  if (platId.startsWith("gnon")) return "beignet";
  if (platId.startsWith("galette")) return "galette";
  if (["dolo", "bissap", "zoom-koom", "gingembre"].includes(platId)) return "boisson";
  return "autre";
}

export const BONS: Record<Famille, string[]> = {
  poulet: [
    "La peau croustille et la chair reste ferme. Un vrai poulet bicyclette.",
    "On a mangé avec les doigts et plus personne n’a parlé pendant dix minutes.",
    "Le gingembre ressort bien, on sent que ça a mariné longtemps.",
    "Braisé juste ce qu’il faut. J’en ai commandé un deuxième à emporter.",
    "Le goût du charbon est là, sans être brûlé.",
  ],
  pintade: [
    "La pintade se détache toute seule de l’os. Le dolo donne un petit goût fumé.",
    "Servie dans le canari, encore bouillante. Rien à redire.",
    "Mon père est difficile avec la pintade. Il a fini le plat.",
    "La sauce est tellement bonne qu’on a redemandé du riz pour la finir.",
  ],
  ragout: ["La viande est fondante, on n’a même pas eu besoin du couteau.", "Comme celui de ma tante à Koudougou, et c’est un compliment.", "Le piment à part, bonne idée : les enfants ont pu manger."],
  arachide: ["Sauce épaisse, bien arachide, pas trop grasse. Je prends ça tous les vendredis.", "Portion généreuse pour le prix.", "La viande est tendre et le riz n’est pas collé."],
  feuille: ["Le poisson est bien frit, la sauce feuille a du goût.", "Simple et bien fait. On sent les feuilles fraîches."],
  to: ["Un bon tô, léger, qui ne reste pas sur l’estomac.", "Sauce du jour au gombo, parfaite avec le tô.", "Ça fait plaisir de trouver un vrai tô en ville."],
  gonre: ["Le gonré est bien relevé, avec beaucoup de viande.", "Je ne connaissais pas ce plat. Je suis conquis."],
  beignet: ["Croustillants dehors, moelleux dedans. L’assiette est partie en deux minutes.", "Avec un peu de piment, c’est parfait pour attendre les plats."],
  galette: ["Les galettes de mon enfance. J’en ai pris deux fois.", "Encore chaudes, avec juste ce qu’il faut de sucre."],
  boisson: ["Bien frais, pas trop sucré.", "Fait maison, ça se sent tout de suite."],
  autre: ["Très bon, je reprendrai la même chose."],
};

export const MITIGES: Record<Famille, string[]> = {
  poulet: ["Bon goût, mais un côté était trop grillé.", "Il faut le commander en arrivant : quarante minutes d’attente."],
  pintade: ["Bonne sauce, mais la pintade était un peu sèche ce soir-là."],
  ragout: ["Un peu trop salé pour moi."],
  arachide: ["Correct, mais servi tiède."],
  feuille: ["Le poisson était froid au milieu.", "Trop d’huile dans la sauce.", "Portion plus petite que la dernière fois."],
  to: ["Le tô était bon, la sauce un peu fade."],
  gonre: ["Un peu gras à mon goût.", "Bon, mais il y avait surtout des oignons."],
  beignet: ["Bons, mais il n’y en a que cinq par assiette."],
  galette: ["Un peu trop sucrées."],
  boisson: ["Trop sucré pour moi."],
  autre: ["Correct, sans plus."],
};

export const MAISON_BONS = [
  "La cour est calme le soir, on entend à peine la route.",
  "On est venus à huit sans prévenir et ils ont tout arrangé en cinq minutes.",
  "Le serveur se souvenait de ce qu’on avait pris la dernière fois.",
  "Bon rapport qualité-prix, surtout à midi.",
  "Service rapide, même un samedi soir.",
  "",
  "",
];
export const MAISON_MITIGES = ["Bon repas mais longue attente entre les plats.", "La musique était un peu forte pour discuter.", "Un seul serveur pour toute la cour, il courait partout.", ""];

export const REPONSES = [
  "Merci beaucoup ! On garde votre table sous le manguier.",
  "Merci pour votre retour. On a revu la cuisson avec la cuisine, revenez goûter.",
  "Merci à vous, l’équipe est contente de lire ça.",
  "Vous avez raison pour l’attente du samedi. Nous serons un serveur de plus dès cette semaine.",
];

export const LEGENDES = [
  "Dimanche en famille, personne n’a voulu partager.",
  "Pause de midi avec les collègues.",
  "Anniversaire de ma sœur : elle a choisi le plat, on a choisi le reste.",
  "Première fois ici, pas la dernière.",
  "Quand le canari arrive sur la table…",
  "J’ai pris la photo avant, parce qu’après il ne restait rien.",
  "Retour au pays, premier repas.",
  "On avait dit juste un petit plat.",
  "Le samedi, c’est ici et pas ailleurs.",
  "Celui qui a commandé une salade regrette.",
];

export const SIGNALEMENTS: { sujet: string; message: string }[] = [
  { sujet: "Attente", message: "Nous avons attendu plus de 45 minutes, et personne n’est venu nous prévenir." },
  { sujet: "Propreté", message: "La table n’était pas propre à notre arrivée, j’ai dû demander deux fois." },
  { sujet: "Erreur de commande", message: "On nous a apporté un plat que nous n’avions pas commandé. Corrigé, mais avec du retard." },
  { sujet: "Service", message: "Le ton du serveur avec mon ami était déplacé. Je préfère vous le dire directement." },
  { sujet: "Plat", message: "Le riz était trop salé, je n’ai pas pu le finir." },
];
