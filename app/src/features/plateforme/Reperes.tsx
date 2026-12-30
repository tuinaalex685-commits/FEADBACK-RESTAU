"use client";

import { useEffect, useRef, useState } from "react";
import { cadre } from "@/features/site/base";
import { cn } from "@/ui/cn";

/** Les catégories du menu et les rubriques du restaurant : le trait jaune suit la lecture. */
export function Reperes({ liste }: { liste: [string, string][] }) {
  const [vu, setVu] = useState("");
  const piste = useRef<HTMLUListElement>(null);
  const ids = liste.map(([id]) => id).join(" ");
  useEffect(() => {
    const oeil = new IntersectionObserver((l) => l.forEach((e) => {
      if (!e.isIntersecting) return;
      setVu(e.target.id);
      const ul = piste.current, a = ul?.querySelector<HTMLElement>(`[href="#${e.target.id}"]`);
      if (ul && a) ul.scrollTo({ left: a.offsetLeft - ul.clientWidth / 3, behavior: "smooth" });
    }), { rootMargin: "-25% 0px -70% 0px" });
    ids.split(" ").forEach((id) => { const e = document.getElementById(id); if (e) oeil.observe(e); });
    return () => oeil.disconnect();
  }, [ids]);
  return (
    <nav aria-label="Rubriques du restaurant" className="sticky top-0 z-30 bg-nuit text-white">
      <ul ref={piste} className={cn(cadre, "relative flex gap-7 overflow-x-auto [scrollbar-width:none] lg:gap-10")}>
        {liste.map(([id, nom]) => (
          <li key={id} className="shrink-0"><a href={`#${id}`} aria-current={vu === id ? "location" : undefined} className="group relative flex h-14 items-center no-underline -outline-offset-4">{nom}<span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-jaune transition-transform duration-500 ease-sortie group-aria-[current]:scale-x-100" /></a></li>
        ))}
      </ul>
    </nav>
  );
}
