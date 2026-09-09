import {
  House,
  Path,
  Wind,
  UsersThree,
  ChartLine,
  SlidersHorizontal,
} from "@phosphor-icons/react";

export const ONGLETS = [
  { id: "accueil", label: "Accueil", icon: House },
  { id: "sorties", label: "Sorties", icon: Path },
  { id: "meteo", label: "Météo", icon: Wind },
  { id: "flotte", label: "Flotte", icon: UsersThree },
  { id: "cooperative", label: "Coopérative", icon: ChartLine },
  { id: "reglages", label: "Réglages", icon: SlidersHorizontal },
];

function Marque() {
  return (
    <svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true" className="shrink-0">
      <rect width="32" height="32" rx="7" fill="var(--card)" stroke="var(--border)" />
      <path
        d="M4 24a12 12 0 0 1 24 0"
        fill="none"
        stroke="var(--primary)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="16" cy="9.5" r="3" fill="var(--primary)" />
    </svg>
  );
}

export default function Layout({ page, onNavigate, children }) {
  return (
    <div className="min-h-[100dvh]">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center gap-4 px-4">
          <div className="flex items-center gap-2 font-mono text-[0.78rem] tracking-[0.08em] whitespace-nowrap">
            <Marque />
            <span className="hidden sm:inline">PÊCHE-SAT CI</span>
          </div>

          <nav className="ml-auto flex items-center gap-1 overflow-x-auto">
            {ONGLETS.map(({ id, label, icon: Icon }) => {
              const actif = page === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  aria-current={actif ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 font-mono text-[0.74rem] tracking-[0.03em] transition-colors ${
                    actif
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  }`}
                >
                  <Icon size={16} weight={actif ? "fill" : "regular"} />
                  <span className="hidden md:inline">{label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>

      <footer className="mx-auto max-w-6xl px-4 pb-10">
        <p className="border-t border-border pt-4 font-mono text-[0.7rem] leading-relaxed text-muted-foreground">
          Données publiques MODIS-Aqua (NASA), NOAA OISST, NOAA GFS. Les seuils sont un
          indicateur calibré à dire d'expert, pas une promesse de prise.
        </p>
      </footer>
    </div>
  );
}
