"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useSyncExternalStore } from "react";
import { cn } from "@/ui/cn";
import { IconCoeur } from "@/ui/icons";

/**
 * « J'aime » façon réseau social. Maquette : le choix est gardé dans CE navigateur (localStorage),
 * en attendant le compte client du lot 4 où il sera enregistré côté serveur (un j'aime par compte).
 */
const cle = (id: string) => `tp:coeur:${id}`;
const abonnes = new Set<() => void>();
const ecouter = (f: () => void) => {
  abonnes.add(f);
  window.addEventListener("storage", f);
  return () => {
    abonnes.delete(f);
    window.removeEventListener("storage", f);
  };
};

export function BoutonCoeur({ id, total, libelle, vertical, sombre }: { id: string; total: number; libelle: string; vertical?: boolean; sombre?: boolean }) {
  const aime = useSyncExternalStore(
    ecouter,
    () => localStorage.getItem(cle(id)) === "1",
    () => false,
  );
  const reduit = useReducedMotion();
  const compte = total + (aime ? 1 : 0);

  const basculer = () => {
    if (aime) localStorage.removeItem(cle(id));
    else localStorage.setItem(cle(id), "1");
    abonnes.forEach((f) => f());
    if (!aime && !reduit) navigator.vibrate?.(8);
  };

  return (
    <button
      type="button"
      onClick={basculer}
      aria-pressed={aime}
      aria-label={`${aime ? "Ne plus aimer" : "Aimer"} ${libelle}, ${compte} j'aime`}
      className={cn(
        "group relative inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full transition-colors",
        vertical ? "flex-col gap-0.5" : "gap-1.5 px-2",
        sombre ? "text-papier" : "text-taupe hover:text-encre",
      )}
    >
      <span className="relative grid place-items-center">
        {/* Petite gerbe de points à l'instant où l'on aime. */}
        <AnimatePresence>
          {aime && !reduit && (
            <motion.span key="gerbe" aria-hidden className="pointer-events-none absolute inset-0" initial="debut" animate="fin" exit={{ opacity: 0 }}>
              {Array.from({ length: 6 }, (_, i) => (
                <motion.span
                  key={i}
                  className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-coeur"
                  variants={{
                    debut: { x: "-50%", y: "-50%", scale: 0, opacity: 1 },
                    fin: { x: `calc(-50% + ${Math.cos((i / 6) * Math.PI * 2) * 15}px)`, y: `calc(-50% + ${Math.sin((i / 6) * Math.PI * 2) * 15}px)`, scale: [0, 1, 0], opacity: [1, 1, 0] },
                  }}
                  transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
                />
              ))}
            </motion.span>
          )}
        </AnimatePresence>
        <motion.span
          key={aime ? "plein" : "vide"}
          initial={reduit ? false : { scale: aime ? 0.4 : 0.85 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 520, damping: 14 }}
          className={cn("grid place-items-center", aime && "text-coeur")}
        >
          <IconCoeur plein={aime} size={vertical ? 24 : 20} />
        </motion.span>
      </span>
      {/* Le chiffre reste en couleur de texte : le rouge vif seul n'atteint pas le contraste AA sur fond clair. */}
      <span className={cn("text-[0.8rem] font-semibold chiffres", aime && !sombre && "text-encre")}>{compte}</span>
    </button>
  );
}
