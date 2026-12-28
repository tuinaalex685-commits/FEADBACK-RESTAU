"use client";

import { Player, type PlayerRef } from "@remotion/player";
import { useEffect, useRef, useState } from "react";
import { PARCOURS, ParcoursFlottant } from "./ParcoursFlottant";

/** Image fixe montrée quand l'utilisateur a demandé moins d'animations : l'étape du QR. */
const IMAGE_FIXE = Math.round(PARCOURS.duree * 0.5);

export function LecteurInterne() {
  const ref = useRef<PlayerRef>(null);
  const boite = useRef<HTMLDivElement>(null);
  const [reduit, setReduit] = useState(false);

  useEffect(() => {
    const requete = window.matchMedia("(prefers-reduced-motion: reduce)");
    const maj = () => setReduit(requete.matches);
    maj();
    requete.addEventListener("change", maj);
    return () => requete.removeEventListener("change", maj);
  }, []);

  // Pause hors écran : on n'use pas la batterie des petits téléphones pour rien.
  useEffect(() => {
    const el = boite.current;
    const lecteur = ref.current;
    if (!el || !lecteur) return;
    if (reduit) {
      lecteur.pause();
      lecteur.seekTo(IMAGE_FIXE);
      return;
    }
    const obs = new IntersectionObserver(
      ([entree]) => (entree.isIntersecting ? lecteur.play() : lecteur.pause()),
      { threshold: 0.15 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduit]);

  return (
    <div ref={boite} className="absolute inset-0" aria-hidden>
      <Player
        ref={ref}
        component={ParcoursFlottant}
        durationInFrames={PARCOURS.duree}
        fps={PARCOURS.fps}
        compositionWidth={PARCOURS.largeur}
        compositionHeight={PARCOURS.hauteur}
        style={{ width: "100%", height: "100%", backgroundColor: "transparent" }}
        loop
        initialFrame={reduit ? IMAGE_FIXE : 0}
        controls={false}
        clickToPlay={false}
        doubleClickToFullscreen={false}
        spaceKeyToPlayOrPause={false}
        acknowledgeRemotionLicense
      />
    </div>
  );
}
