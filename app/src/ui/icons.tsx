import type { SVGProps } from "react";

/**
 * Jeu d'icônes dessiné pour TablePulse : grille 24, trait 1,75, extrémités rondes.
 * Décoratives par défaut (aria-hidden) : le texte voisin porte le sens.
 */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 20, children, ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const IconFleche = (p: IconProps) => (
  <Base {...p}><path d="M5 12h13M13 6.5 18.5 12 13 17.5" /></Base>
);
export const IconCoche = (p: IconProps) => (
  <Base {...p}><path d="m5 12.5 4.2 4.2L19 7" /></Base>
);
export const IconCroix = (p: IconProps) => (
  <Base {...p}><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></Base>
);
export const IconPlus = (p: IconProps) => (
  <Base {...p}><path d="M12 5.5v13M5.5 12h13" /></Base>
);
export const IconMoins = (p: IconProps) => (
  <Base {...p}><path d="M5.5 12h13" /></Base>
);
export const IconAssiette = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8.25" />
    <circle cx="12" cy="12" r="4.5" />
  </Base>
);
export const IconTicket = (p: IconProps) => (
  <Base {...p}>
    <path d="M5 3.75h14v16.5l-2.33-1.5-2.34 1.5L12 18.75l-2.33 1.5-2.34-1.5L5 20.25z" />
    <path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4" />
  </Base>
);
export const IconBulle = (p: IconProps) => (
  <Base {...p}>
    <path d="M4.5 6.25A2.25 2.25 0 0 1 6.75 4h10.5a2.25 2.25 0 0 1 2.25 2.25v8a2.25 2.25 0 0 1-2.25 2.25H11l-4.25 3.5v-3.5h0A2.25 2.25 0 0 1 4.5 14.25z" />
  </Base>
);
export const IconPersonnes = (p: IconProps) => (
  <Base {...p}>
    <circle cx="9" cy="8.5" r="3.25" />
    <path d="M3.5 19.25c.6-3.1 2.8-5 5.5-5s4.9 1.9 5.5 5" />
    <path d="M15.5 5.6a3.25 3.25 0 0 1 0 5.8M17.5 14.6c1.6.7 2.7 2.3 3 4.65" />
  </Base>
);
export const IconAlerte = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 4 21 19.5H3z" />
    <path d="M12 10v4.25M12 16.9v.1" />
  </Base>
);
export const IconHorsLigne = (p: IconProps) => (
  <Base {...p}>
    <path d="M3.5 9.25a12.5 12.5 0 0 1 4-2.45M10.75 6.1A12.4 12.4 0 0 1 20.5 9.25M6.6 12.6a7.6 7.6 0 0 1 3-1.6M14.6 11.2a7.6 7.6 0 0 1 2.8 1.4M9.9 15.9a3.4 3.4 0 0 1 4.2 0M12 19v.1" />
    <path d="M4 4l16 16" />
  </Base>
);
export const IconEtoile = ({ plein, ...p }: IconProps & { plein?: boolean }) => (
  <Base {...p} fill={plein ? "currentColor" : "none"}>
    <path d="m12 3.8 2.45 5.05 5.55.78-4.03 3.9.97 5.52L12 16.43l-4.94 2.62.97-5.52L4 9.63l5.55-.78z" />
  </Base>
);

export const IconLoupe = (p: IconProps) => (
  <Base {...p}><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 4.5 4.5" /></Base>
);
export const IconMenu = (p: IconProps) => (
  <Base {...p}><path d="M4 8h16M4 16h10" /></Base>
);
export const IconItineraire = (p: IconProps) => (
  <Base {...p}><path d="M12 21s-6-5.6-6-10.5a6 6 0 0 1 12 0C18 15.4 12 21 12 21Z" /><circle cx="12" cy="10.5" r="2.2" /></Base>
);
export const IconProfil = (p: IconProps) => (
  <Base {...p}><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c1.2-3.4 3.8-5 7-5s5.8 1.6 7 5" /></Base>
);
export const IconPhoto = (p: IconProps) => (
  <Base {...p}><rect x="3.5" y="6" width="17" height="13" rx="3" /><path d="M8.5 6 10 3.8h4L15.5 6" /><circle cx="12" cy="12.5" r="3.2" /></Base>
);
/** Bulle de discussion avec combiné : signale WhatsApp sans reproduire son logo. */
export const IconWhatsApp = (p: IconProps) => (
  <Base {...p}>
    <path d="M4.5 19.5 5.6 16A8 8 0 1 1 8.4 18.6Z" />
    <path d="M9.4 9.2c.2 2.2 2.6 4.6 4.9 5 .6.1 1.1-.4 1.3-.9l.2-.6-1.6-.8-.7.7c-.8-.3-1.7-1.2-2-2l.7-.7-.8-1.6-.6.2c-.5.2-1 .7-.9 1.2Z" />
  </Base>
);

export const IconPartager = (p: IconProps) => (
  <Base {...p}><path d="M13.5 5.5 20 11.5l-6.5 6v-3.6C8.6 13.7 5.6 15.3 4 18.5c.3-5.3 3.6-9 9.5-9.4z" /></Base>
);
export const IconGrille = (p: IconProps) => (
  <Base {...p}><rect x="4" y="4" width="6.5" height="16" rx="1.2" /><rect x="13.5" y="4" width="6.5" height="16" rx="1.2" /></Base>
);
export const IconReglages = (p: IconProps) => (
  <Base {...p}><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></Base>
);
export const IconMaison = (p: IconProps) => (
  <Base {...p}><path d="M4 11.5 12 4.5l8 7M6 10v9.5h12V10M10 19.5v-5h4v5" /></Base>
);
export const IconPause = (p: IconProps) => (
  <Base {...p}><path d="M9 6v12M15 6v12" /></Base>
);
export const IconLecture = (p: IconProps) => (
  <Base {...p}><path d="M8.5 5.5v13l10-6.5z" /></Base>
);

/** Cœur des « j'aime » : plein et rouge quand on a aimé. */
export const IconCoeur = ({ plein, ...p }: IconProps & { plein?: boolean }) => (
  <Base {...p} fill={plein ? "currentColor" : "none"}>
    <path d="M12 20.2s-7.6-4.6-7.6-10.1A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.6 2.7c0 5.5-7.6 10.1-7.6 10.1Z" />
  </Base>
);
