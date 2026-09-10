import {
  ChartLineUp,
  Compass,
  FishSimple,
  GearSix,
  UsersThree,
  Wind,
} from "@phosphor-icons/react";

export const ONGLETS = [
  { id: "accueil", label: "Accueil", icon: Compass },
  { id: "sorties", label: "Sorties", icon: FishSimple },
  { id: "meteo", label: "Météo", icon: Wind },
  { id: "flotte", label: "Flotte", icon: UsersThree },
  { id: "cooperative", label: "Coopérative", icon: ChartLineUp },
  { id: "reglages", label: "Réglages", icon: GearSix },
];

// Lever de jour sur la mer : une vague teal, un soleil corail.
function Marque() {
  return (
    <svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true" className="shrink-0">
      <rect x="0.5" y="0.5" width="35" height="35" rx="9" fill="white" stroke="var(--border)" />
      <circle cx="18" cy="14" r="4" fill="var(--soleil)" />
      <path
        d="M5 25c3.2-2.6 5.8-2.6 9 0s5.8 2.6 9 0 5.8-2.6 8-.4"
        fill="none"
        stroke="var(--primary)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Layout({ page, onNavigate, children }) {
  return (
    <div className="min-h-[100dvh]">
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 shadow-[0_1px_0_rgba(0,0,0,0.02),0_8px_24px_-16px_rgba(20,80,110,0.18)] backdrop-blur-md">
        <div className="mx-auto flex h-[70px] max-w-6xl items-center gap-4 px-4">
          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <Marque />
            <div className="hidden leading-tight sm:block">
              <p className="font-mono text-[0.82rem] font-medium tracking-[0.06em] text-foreground">
                PÊCHE-SAT CI
              </p>
              <p className="text-[0.66rem] text-muted-foreground">Espace de pilotage</p>
            </div>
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
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-[0.8rem] font-medium transition-colors ${
                    actif
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  <Icon size={18} weight={actif ? "fill" : "regular"} />
                  <span className="hidden md:inline">{label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>

      <footer className="mx-auto max-w-6xl px-4 pb-10">
        <p className="border-t border-border pt-4 text-[0.72rem] leading-relaxed text-muted-foreground">
          Données publiques MODIS-Aqua (NASA), NOAA OISST, NOAA GFS, ETOPO1. Les seuils
          sont un indicateur calibré à dire d'expert, pas une promesse de prise.
        </p>
      </footer>
    </div>
  );
}
