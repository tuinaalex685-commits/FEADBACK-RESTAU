"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/ui/cn";

/**
 * Rail des catégories du menu : il reste collé en haut et suit la lecture.
 * La catégorie lue est repérée par IntersectionObserver (aucun calcul à chaque défilement),
 * et le rail défile tout seul pour la garder visible sur mobile.
 */
export function RailCategories({ categories }: { categories: { id: string; nom: string }[] }) {
  const [active, setActive] = useState(categories[0]?.id);
  const rail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sections = categories.map((c) => document.getElementById(`cat-${c.id}`)).filter((s): s is HTMLElement => !!s);
    const obs = new IntersectionObserver(
      (entrees) => {
        const visibles = entrees.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visibles[0]) setActive(visibles[0].target.id.replace(/^cat-/, ""));
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    sections.forEach((s) => obs.observe(s));
    return () => obs.disconnect();
  }, [categories]);

  useEffect(() => {
    const lien = rail.current?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    if (!lien || !rail.current) return;
    const r = rail.current;
    r.scrollTo({ left: lien.offsetLeft - r.clientWidth / 2 + lien.clientWidth / 2, behavior: "smooth" });
  }, [active]);

  return (
    <nav aria-label="Catégories du menu" className="sticky top-[4.4rem] z-20 -mx-5 bg-farine/90 px-5 py-3 backdrop-blur-md sm:-mx-8 sm:px-8 lg:top-[5.2rem]">
      <div ref={rail} className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {categories.map((c) => {
          const estActive = c.id === active;
          return (
            <a
              key={c.id}
              href={`#cat-${c.id}`}
              data-cat={c.id}
              aria-current={estActive ? "true" : undefined}
              className={cn(
                "relative inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-[0.95rem] font-semibold transition-colors",
                estActive ? "text-sur-resto" : "text-encre/75 hover:text-encre",
              )}
            >
              {estActive && <motion.span layoutId="cat-active" className="absolute inset-0 rounded-full bg-resto" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
              <span className="relative">{c.nom}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
