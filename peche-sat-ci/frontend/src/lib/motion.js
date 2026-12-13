import gsap from "gsap";

// Courbes et durées partagées : tout le mouvement de l'espace vient d'ici.
export const EASE = "expo.out";
export const DUREE = { micro: 0.18, ui: 0.26, recit: 0.9 };

export function mouvementReduit() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

// Fait monter un nombre affiché dans `el` de 0 à `cible`.
export function compter(el, cible, { decimales = 0, suffixe = "", duree = DUREE.recit } = {}) {
  const fin = `${Number(cible).toFixed(decimales)}${suffixe}`;
  if (mouvementReduit()) {
    el.textContent = fin;
    return null;
  }
  const etat = { v: 0 };
  return gsap.to(etat, {
    v: Number(cible),
    duration: duree,
    ease: EASE,
    onUpdate: () => {
      el.textContent = `${etat.v.toFixed(decimales)}${suffixe}`;
    },
    onComplete: () => {
      el.textContent = fin;
    },
  });
}

// Bascule de thème : un cercle qui s'ouvre depuis le bouton cliqué
// (View Transitions). Sans support ou en mouvement réduit : bascule nette.
export function basculerAvecTransition(evenement, basculer) {
  if (!document.startViewTransition || mouvementReduit()) {
    basculer();
    return;
  }
  const x = evenement?.clientX ?? window.innerWidth;
  const y = evenement?.clientY ?? 0;
  const rayon = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const transition = document.startViewTransition(() => {
    basculer();
  });
  transition.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rayon}px at ${x}px ${y}px)`] },
      { duration: 520, easing: "cubic-bezier(0.23, 1, 0.32, 1)", pseudoElement: "::view-transition-new(root)" },
    );
  });
}
