// Entrée douce au montage, en CSS pur (voir `.reveal` dans index.css).
//
// Motivation : la version précédente s'appuyait sur `motion`. Sous React 19 en
// StrictMode, le double montage laissait parfois l'élément bloqué à son état
// initial (opacity 0), rendant tout un panneau invisible. Une animation CSS avec
// `animation-fill-mode: both` finit toujours sur l'état finale et l'y maintient :
// aucun minutage JS, aucun état à synchroniser, rien qui puisse rester coincé.
// Se réduit à rien si l'utilisateur a demandé moins d'animation.
export default function Reveal({ children, delay = 0, className = "" }) {
  return (
    <div className={`reveal ${className}`} style={{ "--reveal-delay": `${delay}s` }}>
      {children}
    </div>
  );
}
