import { decision } from "@/lib/statut";

// La ponctuation de la marque : PARTEZ / ATTENDEZ / ÉVITEZ.
// Le point coloré porte un sens (l'état de la sortie), il n'est pas décoratif.
export default function DecisionBadge({ valeur, taille = "md" }) {
  const d = decision(valeur);
  const paddings = taille === "sm" ? "px-2 py-0.5 text-[0.68rem]" : "px-2.5 py-1 text-[0.72rem]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-mono tracking-[0.04em] whitespace-nowrap ${paddings}`}
      style={{
        color: d.jeton,
        borderColor: `color-mix(in oklch, ${d.jeton} 42%, transparent)`,
        background: `color-mix(in oklch, ${d.jeton} 14%, var(--card))`,
      }}
    >
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full"
        style={{ background: "currentColor" }}
      />
      {d.libelle}
    </span>
  );
}
