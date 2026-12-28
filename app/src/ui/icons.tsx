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
