import { encode } from "uqr";
import { cn } from "./cn";

export type LigneTicket = { plat: string; quantite: number };

type TicketProps = {
  restaurant: string;
  numero: string;
  table: string;
  /** Absent : la salle partage un seul accès, le nom du serveur n'est pas connu. */
  serveur?: string;
  heure: string;
  date: string;
  lignes: LigneTicket[];
  /** Adresse encodée dans le QR. */
  lienQr: string;
  /** Code court lisible, affiché sous le QR. */
  codeCourt: string;
  imprimer?: boolean;
  className?: string;
};

/** Construit un seul tracé SVG à partir de la matrice du QR (rendu serveur, 0 Ko de JS). */
export function tracerQr(texte: string) {
  const { data, size } = encode(texte, { ecc: "M", border: 0 });
  let d = "";
  data.forEach((ligne, y) =>
    ligne.forEach((noir, x) => {
      if (noir) d += `M${x} ${y}h1v1h-1z`;
    }),
  );
  return { d, size };
}

/**
 * Le ticket : l'objet signature de TablePulse.
 * Une expérience de consommation vérifiée, telle qu'elle est remise au client.
 * Ce n'est pas une addition : aucun prix n'y figure.
 */
export function Ticket({
  restaurant,
  numero,
  table,
  serveur,
  heure,
  date,
  lignes,
  lienQr,
  codeCourt,
  imprimer = false,
  className,
}: TicketProps) {
  const qr = tracerQr(lienQr);
  const total = lignes.reduce((n, l) => n + l.quantite, 0);

  return (
    <figure
      className={cn("relative w-full max-w-[22rem] drop-shadow-[0_18px_22px_rgb(20_20_20/0.22)]", imprimer && "animate-impression", className)}
      aria-label={`Ticket d'expérience ${numero}, table ${table}`}
    >
      <div className="perfore bg-papier px-6 pb-8 pt-9 text-encre">
        <header className="flex items-baseline justify-between gap-4 border-b border-dashed border-taupe/50 pb-4">
          <p className="text-[1.35rem] font-extrabold leading-none tracking-tight [font-variation-settings:'wdth'_80]">
            {restaurant}
          </p>
          <p className="font-data text-[0.7rem] text-taupe [font-variation-settings:'wdth'_80]">{numero}</p>
        </header>

        <dl className="grid grid-cols-3 gap-2 py-4 font-data text-[0.72rem] [font-variation-settings:'wdth'_80]">
          <div>
            <dt className="text-taupe">Table</dt>
            <dd className="mt-0.5 text-base font-semibold text-encre">{table}</dd>
          </div>
          {serveur && <div>
            <dt className="text-taupe">Servi par</dt>
            <dd className="mt-0.5 text-base font-semibold text-encre">{serveur}</dd>
          </div>}
          <div className={cn("text-right", !serveur && "col-span-2")}>
            <dt className="text-taupe">{date}</dt>
            <dd className="mt-0.5 text-base font-semibold text-encre chiffres">{heure}</dd>
          </div>
        </dl>

        <ul className="space-y-2 border-y border-dashed border-taupe/50 py-4" aria-label="Plats servis">
          {lignes.map((l) => (
            <li key={l.plat} className="flex items-baseline gap-3 text-[0.98rem]">
              <span className="font-data text-[0.78rem] text-taupe chiffres [font-variation-settings:'wdth'_80]">
                {String(l.quantite).padStart(2, "0")}
              </span>
              <span className="flex-1 font-medium">{l.plat}</span>
            </li>
          ))}
        </ul>
        <p className="pt-2 text-right font-data text-[0.7rem] text-taupe [font-variation-settings:'wdth'_80]">
          {total} {total > 1 ? "plats servis" : "plat servi"}
        </p>

        <div className="mt-5 flex items-center gap-5">
          <svg
            viewBox={`-1 -1 ${qr.size + 2} ${qr.size + 2}`}
            className="size-[6.5rem] shrink-0 rounded-md bg-papier"
            shapeRendering="crispEdges"
            role="img"
            aria-label="QR à scanner pour donner son avis"
          >
            <path d={qr.d} fill="currentColor" />
          </svg>
          <div className="min-w-0">
            <p className="text-[0.95rem] font-semibold leading-snug">
              Scannez pour noter chaque plat
            </p>
            <p className="mt-2 font-data text-[0.8rem] tracking-wider text-encre [font-variation-settings:'wdth'_80]">
              {codeCourt}
            </p>
          </div>
        </div>
      </div>
    </figure>
  );
}

/**
 * Verso du ticket : le QR en grand, pour un scan facile depuis l'écran du serveur (D-25).
 */
export function TicketVerso({ lienQr, codeCourt, table }: { lienQr: string; codeCourt: string; table: string }) {
  const qr = tracerQr(lienQr);
  return (
    <div className="perfore flex h-full flex-col items-center justify-center gap-5 bg-papier px-6 py-9 text-encre">
      <p className="text-center text-[1.35rem] font-extrabold leading-tight [font-variation-settings:'wdth'_80]">
        Table {table} : scannez pour noter vos plats
      </p>
      <svg
        viewBox={`-2 -2 ${qr.size + 4} ${qr.size + 4}`}
        className="aspect-square w-full max-w-[15rem] rounded-lg bg-white"
        shapeRendering="crispEdges"
        role="img"
        aria-label={`QR de la table ${table}`}
      >
        <path d={qr.d} fill="#141414" />
      </svg>
      <div className="text-center">
        <p className="font-data text-lg tracking-wider [font-variation-settings:'wdth'_80]">{codeCourt}</p>
        <p className="mt-1 text-sm text-taupe">Valable 5 heures</p>
      </div>
    </div>
  );
}
