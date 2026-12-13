// Bande d'indicateurs : un seul panneau découpé en cellules, plutôt
// qu'une rangée de cartes identiques. Les chiffres restent alignés
// (tabular-nums) ; une cellule peut porter un ton (« soleil »).
export function Indicateur({ label, valeur, note, icone: Icone = null, ton = null }) {
  const couleur = ton ? `var(--${ton})` : undefined;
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
        {valeur}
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
