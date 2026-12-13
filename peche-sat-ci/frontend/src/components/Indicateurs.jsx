// Bande d'indicateurs : un seul panneau découpé en cellules, plutôt
// qu'une rangée de cartes identiques. Les chiffres restent alignés
// (tabular-nums) ; une cellule peut porter un ton (« soleil »).
import { useLayoutEffect, useRef } from "react";

import { compter } from "@/lib/motion";

const NUMERIQUE = /^(\d+)(?:[.,](\d+))?(%?)$/;

export function Indicateur({ label, valeur, note, icone: Icone = null, ton = null }) {
  const couleur = ton ? `var(--${ton})` : undefined;
  const chiffre = useRef(null);

  // Les valeurs numériques montent jusqu'à leur valeur à l'arrivée des données.
  useLayoutEffect(() => {
    const m = NUMERIQUE.exec(String(valeur));
    if (!m || !chiffre.current) return;
    const decimales = m[2] ? m[2].length : 0;
    const sep = String(valeur).includes(",") ? "," : ".";
    const cible = Number(`${m[1]}.${m[2] || 0}`);
    const tween = compter(chiffre.current, cible, { decimales, suffixe: m[3] });
    if (sep === "," && tween) {
      tween.eventCallback("onUpdate", () => {
        chiffre.current.textContent = `${tween.targets()[0].v.toFixed(decimales).replace(".", ",")}${m[3]}`;
      });
      tween.eventCallback("onComplete", () => {
        chiffre.current.textContent = String(valeur);
      });
    }
    return () => tween?.kill();
  }, [valeur]);

  return (
    <div className="flex min-w-0 flex-col gap-1.5 p-4 sm:p-5">
      <p className="flex items-center gap-1.5 text-[0.8125rem] text-muted-foreground">
        {Icone && <Icone size={15} weight="fill" style={{ color: couleur }} />}
        <span className="truncate">{label}</span>
      </p>
      <p
        className="text-[1.75rem] leading-none font-semibold tabular-nums tracking-[-0.025em]"
        style={ton ? { color: couleur } : undefined}
      >
        <span ref={chiffre}>{valeur}</span>
      </p>
      {note && <p className="text-[0.75rem] leading-snug text-muted-foreground">{note}</p>}
    </div>
  );
}

export default function Indicateurs({ children }) {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border shadow-[var(--ombre-panneau)] lg:grid-cols-4 [&>*]:bg-card">
      {children}
    </div>
  );
}
