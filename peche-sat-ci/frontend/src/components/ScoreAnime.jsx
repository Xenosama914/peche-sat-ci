import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";

// Le seul moment animé de l'espace : quand une lecture arrive, le score
// monte jusqu'à sa valeur et la jauge se remplit dans la couleur de la
// décision. Respecte « réduire les animations » (valeur finale directe).
export default function ScoreAnime({ valeur, couleur }) {
  const chiffre = useRef(null);
  const jauge = useRef(null);

  useLayoutEffect(() => {
    const cible = Number(valeur) || 0;
    const mm = gsap.matchMedia();
    mm.add(
      {
        anime: "(prefers-reduced-motion: no-preference)",
        calme: "(prefers-reduced-motion: reduce)",
      },
      (ctx) => {
        if (ctx.conditions.calme) {
          chiffre.current.textContent = String(cible);
          gsap.set(jauge.current, { scaleX: cible / 100 });
          return;
        }
        const etat = { v: 0 };
        gsap
          .timeline({ defaults: { ease: "expo.out" } })
          .to(etat, {
            v: cible,
            duration: 0.9,
            onUpdate: () => {
              chiffre.current.textContent = String(Math.round(etat.v));
            },
          })
          .fromTo(jauge.current, { scaleX: 0 }, { scaleX: cible / 100, duration: 0.9 }, 0);
      },
    );
    return () => mm.revert();
  }, [valeur]);

  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span
          ref={chiffre}
          className="text-[3rem] leading-none font-semibold tabular-nums tracking-[-0.03em]"
        >
          {valeur}
        </span>
        <span className="font-mono text-[0.8125rem] text-muted-foreground">/ 100</span>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
        <div
          ref={jauge}
          className="h-full w-full origin-left rounded-full"
          style={{ background: couleur, transform: `scaleX(${(Number(valeur) || 0) / 100})` }}
        />
      </div>
    </div>
  );
}
