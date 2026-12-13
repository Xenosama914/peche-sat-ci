import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { useApp } from "@/context/AppContext";
import { decision as infoDecision } from "@/lib/statut";
import { compter, mouvementReduit } from "@/lib/motion";

gsap.registerPlugin(ScrollTrigger);

// Pastille de décision, aux couleurs du produit.
export function DecisionPuce({ d, grand = false }) {
  const { t } = useApp();
  const jeton = infoDecision(d).jeton;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-mono font-medium whitespace-nowrap uppercase ${
        grand ? "px-3.5 py-1.5 text-[0.95rem]" : "px-2.5 py-0.5 text-[0.82em]"
      }`}
      style={{
        color: `color-mix(in oklab, ${jeton} 55%, white)`,
        background: `color-mix(in oklab, ${jeton} 26%, transparent)`,
        boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${jeton} 55%, transparent)`,
      }}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: jeton }} />
      {t.decisions[d] || d}
    </span>
  );
}

// Variante pour fond clair.
export function DecisionPuceClaire({ d }) {
  const { t } = useApp();
  const jeton = infoDecision(d).jeton;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[0.82em] font-medium whitespace-nowrap uppercase"
      style={{
        color: jeton,
        background: `color-mix(in oklab, ${jeton} 12%, var(--card))`,
        boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${jeton} 40%, transparent)`,
      }}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: jeton }} />
      {t.decisions[d] || d}
    </span>
  );
}

/* Une section entre une seule fois quand elle arrive à l'écran : les
   éléments marqués [data-entre] montent en cascade. Visible par défaut ;
   rien ne reste caché si le script ne tourne pas. */
export function Section({ id, className = "", children, ton = "clair" }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    if (mouvementReduit() || !ref.current) return;
    const ctx = gsap.context(() => {
      const cibles = gsap.utils.toArray("[data-entre]");
      if (!cibles.length) return;
      gsap.from(cibles, {
        y: 28,
        autoAlpha: 0,
        duration: 0.8,
        ease: "expo.out",
        stagger: 0.08,
        scrollTrigger: { trigger: ref.current, start: "top 78%", once: true },
      });
      gsap.utils.toArray("[data-compte]").forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: "top 88%",
          once: true,
          onEnter: () =>
            compter(el, Number(el.dataset.compte), { suffixe: el.dataset.suffixe || "", duree: 1.4 }),
        });
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  const fonds = {
    clair: "bg-background text-foreground",
    blanc: "bg-card text-foreground",
    teinte: "bg-[color-mix(in_oklab,var(--primary)_6%,var(--background))] text-foreground",
    nuit: "bg-[oklch(0.17_0.03_240)] text-[oklch(0.95_0.01_200)] [--muted-foreground:oklch(0.78_0.02_220)]",
  };

  return (
    <section id={id} ref={ref} className={`scroll-mt-16 ${fonds[ton]} ${className}`}>
      <div className="mx-auto w-full max-w-[76rem] px-5 py-24 sm:px-8 md:py-32">{children}</div>
    </section>
  );
}

export function Titre({ children, className = "", as: Balise = "h2" }) {
  return (
    <Balise
      data-entre
      className={`max-w-[20ch] text-inherit text-[clamp(2rem,4.2vw,3.4rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance ${className}`}
    >
      {children}
    </Balise>
  );
}

export function Lede({ children, className = "" }) {
  return (
    <p data-entre className={`max-w-[60ch] text-[1.0625rem] leading-relaxed text-muted-foreground ${className}`}>
      {children}
    </p>
  );
}
