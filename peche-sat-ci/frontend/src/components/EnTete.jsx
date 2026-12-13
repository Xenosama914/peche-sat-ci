// En-tête de page commun : un titre, une phrase, des actions à droite.
export default function EnTete({ titre, sousTitre, actions = null }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] sm:text-[2rem]">{titre}</h1>
        {sousTitre && (
          <p className="mt-2 max-w-[64ch] text-[0.9375rem] leading-relaxed text-muted-foreground">
            {sousTitre}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
