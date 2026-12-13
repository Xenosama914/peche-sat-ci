import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";

import { DUREE, EASE, mouvementReduit } from "@/lib/motion";

const MAX = 15;
const BANDES = [
  { de: 0, a: 7, jeton: "var(--statut-partez)" },
  { de: 7, a: 10, jeton: "var(--statut-attendez)" },
  { de: 10, a: MAX, jeton: "var(--statut-evitez)" },
];

// Échelle du vent 0-15 m/s avec les trois seuils du moteur. Quand une
// lecture arrive, le curseur glisse jusqu'à la valeur.
export default function EchelleVent({ vent = null }) {
  const curseur = useRef(null);
  const pct = vent == null ? null : Math.min(Math.max(vent, 0), MAX) / MAX;

  useLayoutEffect(() => {
    if (pct == null || !curseur.current) return;
    const cible = { left: `${pct * 100}%`, autoAlpha: 1 };
    if (mouvementReduit()) gsap.set(curseur.current, cible);
    else
      gsap.fromTo(
        curseur.current,
        { left: "0%", autoAlpha: 0 },
        { ...cible, duration: DUREE.recit, ease: EASE },
      );
  }, [pct]);

  return (
    <div className="pt-2" aria-hidden="true">
      <div className="relative">
        <div className="flex h-2.5 overflow-hidden rounded-full">
          {BANDES.map((b) => (
            <div
              key={b.de}
              style={{
                width: `${((b.a - b.de) / MAX) * 100}%`,
                background: `color-mix(in oklab, ${b.jeton} ${pct == null ? 35 : 70}%, var(--card))`,
              }}
            />
          ))}
        </div>
        {pct != null && (
          <span
            ref={curseur}
            className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-card bg-foreground shadow-[0_1px_4px_oklch(0.2_0.03_230/0.35)]"
            style={{ left: `${pct * 100}%` }}
          />
        )}
      </div>
      <div className="relative mt-2 h-4 font-mono text-[0.7rem] text-muted-foreground tabular-nums">
        {[0, 7, 10, MAX].map((v) => (
          <span
            key={v}
            className="absolute -translate-x-1/2 whitespace-nowrap first:translate-x-0 last:-translate-x-full"
            style={{ left: `${(v / MAX) * 100}%` }}
          >
            {v}
            {v === MAX ? " m/s" : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
