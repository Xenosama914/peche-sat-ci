import { Info } from "@phosphor-icons/react";

import { useApp } from "@/context/AppContext";

// Mention discrète : les pêcheurs et l'historique affichés sont fictifs.
// L'honnêteté sur les données fait partie de la démonstration.
export default function BandeauDemo() {
  const { t } = useApp();
  return (
    <p
      role="note"
      className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/50 px-4 py-2.5 text-[0.8125rem] leading-relaxed text-muted-foreground"
    >
      <Info weight="duotone" className="mt-[0.2rem] size-4 shrink-0 text-primary" aria-hidden="true" />
      <span>
        <span className="font-medium text-foreground">{t.demoBanner.title}</span>
        {" · "}
        {t.demoBanner.body}
      </span>
    </p>
  );
}
