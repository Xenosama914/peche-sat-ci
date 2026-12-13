import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";

import { DUREE, EASE, mouvementReduit } from "@/lib/motion";

// Une pastille qui glisse sous l'élément actif d'une navigation.
// `conteneur` est la ref du parent positionné ; l'élément actif porte
// aria-current="page". `axe` : "y" (barre latérale) ou "x" (onglets du bas).
export default function IndicateurGlissant({ conteneur, cle, axe = "y", className = "" }) {
  const pastille = useRef(null);
  const premier = useRef(true);

  useLayoutEffect(() => {
    const parent = conteneur.current;
    const el = pastille.current;
    if (!parent || !el) return;

    function placer(anime) {
      const actif = parent.querySelector('[aria-current="page"]');
      if (!actif) {
        gsap.set(el, { autoAlpha: 0 });
        return;
      }
      const p = parent.getBoundingClientRect();
      const a = actif.getBoundingClientRect();
      const cible =
        axe === "y"
          ? { y: a.top - p.top + parent.scrollTop, height: a.height, autoAlpha: 1 }
          : { x: a.left - p.left, width: a.width, autoAlpha: 1 };
      if (!anime || mouvementReduit()) gsap.set(el, cible);
      else gsap.to(el, { ...cible, duration: DUREE.ui, ease: EASE, overwrite: true });
    }

    placer(!premier.current);
    premier.current = false;

    const ro = new ResizeObserver(() => placer(false));
    ro.observe(parent);
    return () => ro.disconnect();
  }, [conteneur, cle, axe]);

  return <span ref={pastille} aria-hidden="true" className={`pointer-events-none absolute ${className}`} />;
}
