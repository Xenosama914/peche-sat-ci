import { useState } from "react";
import {
  ArrowsClockwise,
  ChartLineUp,
  Compass,
  FishSimple,
  GearSix,
  Globe,
  List,
  Moon,
  Sun,
  UsersThree,
  Wind,
  X,
} from "@phosphor-icons/react";

import { useApp } from "@/context/AppContext";
import { verifierSante } from "@/api/client";

function Marque() {
  return (
    <svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true" className="shrink-0">
      <rect
        x="0.5"
        y="0.5"
        width="35"
        height="35"
        rx="9"
        fill="var(--card)"
        stroke="var(--border)"
      />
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
  const { lang, toggleLang, theme, toggleTheme, apiMode, t } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [checking, setChecking] = useState(false);

  const onglets = [
    { id: "accueil", label: t.nav.accueil, icon: Compass },
    { id: "sorties", label: t.nav.sorties, icon: FishSimple },
    { id: "meteo", label: t.nav.meteo, icon: Wind },
    { id: "flotte", label: t.nav.flotte, icon: UsersThree },
    { id: "cooperative", label: t.nav.cooperative, icon: ChartLineUp },
    { id: "reglages", label: t.nav.reglages, icon: GearSix },
  ];

  async function handleReconnect() {
    setChecking(true);
    await verifierSante();
    setChecking(false);
  }

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <header className="sticky top-0 z-30 h-16 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate("accueil")}
            className="flex items-center gap-2.5 text-left whitespace-nowrap"
          >
            <Marque />
            <div className="hidden leading-tight sm:block">
              <p className="font-mono text-[0.8rem] font-semibold tracking-[0.08em] text-foreground">
                PÊCHE-SAT CI
              </p>
              <p className="text-[0.66rem] text-muted-foreground">{t.nav.subtitle}</p>
            </div>
          </button>

          <nav className="hidden items-center gap-1 lg:flex" aria-label={t.nav.mobileMenu}>
            {onglets.map(({ id, label, icon: Icon }) => {
              const actif = page === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  aria-current={actif ? "page" : undefined}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-[0.82rem] font-medium whitespace-nowrap transition-colors ${
                    actif
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  <Icon size={17} weight={actif ? "fill" : "regular"} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReconnect}
              title={apiMode === "demo" ? t.nav.reconnect : t.nav.liveApi}
              className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 font-mono text-[0.68rem] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground xl:inline-flex"
            >
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full"
                style={{
                  background:
                    apiMode === "live"
                      ? "var(--statut-partez)"
                      : "var(--statut-attendez)",
                }}
              />
              <span>{apiMode === "live" ? t.nav.liveApi : t.nav.demoMode}</span>
              {checking && <ArrowsClockwise size={12} className="animate-spin" />}
            </button>

            <button
              type="button"
              onClick={toggleLang}
              aria-label={t.nav.switchLangAria}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 font-mono text-xs font-semibold uppercase text-foreground transition-colors hover:border-primary/50"
            >
              <Globe size={15} className="text-primary" />
              <span>{lang === "fr" ? "EN" : "FR"}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? t.nav.toggleLight : t.nav.toggleDark}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:border-primary/50"
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={t.nav.mobileMenu}
              aria-expanded={mobileOpen}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-foreground lg:hidden"
            >
              {mobileOpen ? <X size={18} /> : <List size={18} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-b border-border bg-background/95 px-4 py-3 backdrop-blur-md lg:hidden">
            <nav className="grid grid-cols-2 gap-2" aria-label={t.nav.mobileMenu}>
              {onglets.map(({ id, label, icon: Icon }) => {
                const actif = page === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onNavigate(id);
                      setMobileOpen(false);
                    }}
                    aria-current={actif ? "page" : undefined}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      actif
                        ? "bg-primary text-primary-foreground"
                        : "bg-card text-foreground hover:bg-secondary"
                    }`}
                  >
                    <Icon size={17} weight={actif ? "fill" : "regular"} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>

      <footer className="mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6">
        <p className="border-t border-border pt-4 text-[0.74rem] leading-relaxed text-muted-foreground">
          {t.nav.footerNote}
        </p>
      </footer>
    </div>
  );
}
