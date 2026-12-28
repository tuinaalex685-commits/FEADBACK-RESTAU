"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "./cn";

/**
 * Le ticket comme objet : il suit le doigt ou la souris (inclinaison) et se retourne
 * pour montrer le QR en grand. Recto et verso sont rendus côté serveur et passés en enfants.
 * Inclinaison désactivée si l'utilisateur réduit les animations.
 */
export function Ticket3D({
  recto,
  verso,
  inclinaison = -2.5,
  className,
}: {
  recto: ReactNode;
  verso: ReactNode;
  /** Légère rotation au repos, en degrés. */
  inclinaison?: number;
  className?: string;
}) {
  const scene = useRef<HTMLDivElement>(null);
  const [retourne, setRetourne] = useState(false);
  const frame = useRef(0);

  useEffect(() => {
    const el = scene.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    function bouge(e: PointerEvent) {
      const r = el!.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        el!.style.setProperty("--ry", `${x * 16}deg`);
        el!.style.setProperty("--rx", `${-y * 12}deg`);
        el!.style.setProperty("--lx", `${(x + 0.5) * 100}%`);
        el!.style.setProperty("--ly", `${(y + 0.5) * 100}%`);
      });
    }
    function repos() {
      cancelAnimationFrame(frame.current);
      el!.style.setProperty("--ry", "0deg");
      el!.style.setProperty("--rx", "0deg");
    }
    el.addEventListener("pointermove", bouge);
    el.addEventListener("pointerleave", repos);
    return () => {
      el.removeEventListener("pointermove", bouge);
      el.removeEventListener("pointerleave", repos);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  return (
    <div className={cn("flex flex-col items-center gap-4", className)}>
      <div ref={scene} className="w-full max-w-[22rem] [perspective:1100px]">
        <div
          className="relative grid transition-transform duration-500 ease-(--ease-sortie) [transform-style:preserve-3d]"
          style={{
            transform: `rotateZ(${retourne ? 0 : inclinaison}deg) rotateX(var(--rx,0deg)) rotateY(calc(var(--ry,0deg) + ${retourne ? 180 : 0}deg))`,
          }}
        >
          <div className="relative [grid-area:1/1] [backface-visibility:hidden]" aria-hidden={retourne}>
            {recto}
            {/* Reflet du papier qui suit la lumière */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-soft-light"
              style={{ background: "radial-gradient(circle at var(--lx,30%) var(--ly,20%), rgb(255 255 255 / 0.55), transparent 55%)" }}
            />
          </div>
          <div
            className="[grid-area:1/1] [backface-visibility:hidden] [transform:rotateY(180deg)] drop-shadow-[0_18px_22px_rgb(20_20_20/0.22)]"
            aria-hidden={!retourne}
          >
            {verso}
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-pressed={retourne}
        onClick={() => setRetourne((r) => !r)}
        className="min-h-11 rounded-full px-4 text-[0.92rem] font-semibold underline decoration-[1.5px] underline-offset-[0.25em] hover:decoration-mangue"
      >
        {retourne ? "Revoir les plats" : "Agrandir le QR"}
      </button>
    </div>
  );
}
