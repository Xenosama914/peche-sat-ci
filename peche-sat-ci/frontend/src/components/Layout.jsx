import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  Alarm,
  ArrowsClockwise,
  ChartLineUp,
  Compass,
  FishSimple,
  GearSix,
  Moon,
  Sun,
  UsersThree,
  Wind,
} from "@phosphor-icons/react";

import { useApp } from "@/context/AppContext";
import { verifierSante } from "@/api/client";
import IndicateurGlissant from "@/components/IndicateurGlissant";
import { basculerAvecTransition } from "@/lib/motion";

/* Envoi matinal : 03:30 à Abidjan (UTC+0, sans heure d'été). */
const ENVOI_H = 3;
const ENVOI_M = 30;

function minutesAvantEnvoi(maintenant) {
  const cible = new Date(maintenant);
  cible.setUTCHours(ENVOI_H, ENVOI_M, 0, 0);
  if (cible <= maintenant) cible.setUTCDate(cible.getUTCDate() + 1);
  return Math.round((cible - maintenant) / 60000);
}

function useMinutesAvantEnvoi() {
  const [minutes, setMinutes] = useState(() => minutesAvantEnvoi(new Date()));
  useEffect(() => {
    const id = setInterval(() => setMinutes(minutesAvantEnvoi(new Date())), 30_000);
    return () => clearInterval(id);
  }, []);
  return minutes;
}

function Marque({ taille = 32 }) {
  return (
    <svg viewBox="0 0 36 36" width={taille} height={taille} aria-hidden="true" className="shrink-0">
      <rect x="0.5" y="0.5" width="35" height="35" rx="9" fill="var(--card)" stroke="var(--border)" />
      <circle cx="18" cy="14.5" r="4" fill="var(--soleil)" />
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

function useNavigation(t) {
  return [
    {
      id: "today",
      label: t.nav.groupToday,
      items: [
        { id: "accueil", label: t.nav.accueil, icon: Compass },
        { id: "sorties", label: t.nav.sorties, icon: FishSimple },
        { id: "meteo", label: t.nav.meteo, icon: Wind },
      ],
    },
    {
      id: "coop",
      label: t.nav.groupCoop,
      items: [
        { id: "flotte", label: t.nav.flotte, icon: UsersThree },
        { id: "cooperative", label: t.nav.cooperative, icon: ChartLineUp },
      ],
    },
    {
      id: "system",
      label: t.nav.groupSystem,
      items: [{ id: "reglages", label: t.nav.reglages, icon: GearSix }],
    },
  ];
}

function EtatApi({ compact = false }) {
  const { apiMode, t } = useApp();
  const [checking, setChecking] = useState(false);

  async function handleReconnect() {
    setChecking(true);
    await verifierSante();
    setChecking(false);
  }

  const live = apiMode === "live";
  return (
    <button
      type="button"
      onClick={handleReconnect}
      title={live ? t.nav.liveApi : t.nav.reconnect}
      className={`inline-flex items-center gap-2 rounded-md text-[0.78rem] text-muted-foreground transition-colors hover:text-foreground ${
        compact ? "h-9 px-2" : "h-8 w-full px-3 hover:bg-sidebar-accent"
      }`}
    >
      <span className="relative flex size-2">
        {live && (
          <span
            aria-hidden="true"
            className="absolute inline-flex size-full animate-ping rounded-full opacity-50 motion-reduce:hidden"
            style={{ background: "var(--statut-partez)", animationDuration: "2.4s" }}
          />
        )}
        <span
          aria-hidden="true"
          className="relative inline-flex size-2 rounded-full"
          style={{ background: live ? "var(--statut-partez)" : "var(--statut-attendez)" }}
        />
      </span>
      <span className={compact ? "sr-only sm:not-sr-only" : ""}>
        {live ? t.nav.liveApi : t.nav.demoMode}
      </span>
      {checking && <ArrowsClockwise size={12} className="animate-spin" />}
    </button>
  );
}

function ProchainEnvoi() {
  const { t } = useApp();
  const minutes = useMinutesAvantEnvoi();
  const h = Math.floor(minutes / 60);
  const m = String(minutes % 60).padStart(2, "0");
  const delai =
    h > 0 ? t.nav.inHours.replace("{h}", h).replace("{m}", m) : t.nav.inMinutes.replace("{m}", minutes);

  return (
    <div className="mx-3 rounded-lg border border-sidebar-border bg-background/40 px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.75rem] text-muted-foreground">{t.nav.nextDispatch}</span>
        <Alarm size={15} weight="fill" style={{ color: "var(--soleil)" }} />
      </div>
      <p className="mt-0.5 flex items-baseline gap-2">
        <span className="font-mono text-[1.05rem] font-medium tabular-nums">03:30</span>
        <span className="text-[0.75rem] tabular-nums text-muted-foreground">{delai}</span>
      </p>
    </div>
  );
}

function Reglages({ compact = false }) {
  const { lang, toggleLang, theme, toggleTheme, t } = useApp();
  const btn =
    "inline-flex h-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground";
  return (
    <div className={`flex items-center ${compact ? "gap-0.5" : "gap-1 px-3"}`}>
      <button
        type="button"
        onClick={toggleLang}
        aria-label={t.nav.switchLangAria}
        className={`${btn} min-w-9 px-2 font-mono text-[0.75rem] font-medium uppercase`}
      >
        {lang === "fr" ? "EN" : "FR"}
      </button>
      <button
        type="button"
        onClick={(e) =>
          basculerAvecTransition(e, () => {
            document.documentElement.classList.toggle("dark", theme !== "dark");
            flushSync(toggleTheme);
          })
        }
        aria-label={theme === "dark" ? t.nav.toggleLight : t.nav.toggleDark}
        className={`${btn} w-9`}
      >
        <span key={theme} className="icone-theme inline-flex">
          {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
        </span>
      </button>
    </div>
  );
}

export default function Layout({ page, onNavigate, children }) {
  const { t } = useApp();
  const groupes = useNavigation(t);
  const tous = groupes.flatMap((g) => g.items);
  const navLaterale = useRef(null);
  const navMobile = useRef(null);

  return (
    <div className="min-h-[100dvh] lg:grid lg:grid-cols-[15.5rem_1fr]">
      {/* ---------- barre latérale (≥ lg) ---------- */}
      <aside className="sticky top-0 hidden h-[100dvh] flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <button
          type="button"
          onClick={() => onNavigate("accueil")}
          className="flex items-center gap-2.5 px-5 pt-5 pb-6 text-left"
        >
          <Marque />
          <span className="leading-tight">
            <span className="block text-[0.95rem] font-semibold tracking-[-0.01em]">Pêche-Sat CI</span>
            <span className="block text-[0.75rem] text-muted-foreground">{t.nav.subtitle}</span>
          </span>
        </button>

        <nav
          ref={navLaterale}
          className="relative flex-1 space-y-6 overflow-y-auto px-2"
          aria-label={t.nav.mobileMenu}
        >
          <IndicateurGlissant
            conteneur={navLaterale}
            cle={page}
            axe="y"
            className="inset-x-2 top-0 rounded-md bg-sidebar-accent shadow-[0_1px_2px_oklch(0.4_0.05_220/0.08),0_4px_12px_-6px_oklch(0.4_0.06_220/0.18)]"
          />
          {groupes.map((g) => (
            <div key={g.id}>
              <p className="coque-groupe">{g.label}</p>
              <ul className="space-y-0.5">
                {g.items.map(({ id, label, icon: Icon }) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(id)}
                      aria-current={page === id ? "page" : undefined}
                      className="coque-lien"
                    >
                      <Icon size={18} weight={page === id ? "fill" : "regular"} />
                      <span>{label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="space-y-2 border-t border-sidebar-border py-3">
          <ProchainEnvoi />
          <div className="px-2">
            <EtatApi />
          </div>
          <Reglages />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* ---------- barre du haut (< lg) ---------- */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => onNavigate("accueil")}
            className="flex items-center gap-2 text-left"
          >
            <Marque taille={28} />
            <span className="text-[0.92rem] font-semibold tracking-[-0.01em]">Pêche-Sat CI</span>
          </button>
          <div className="flex items-center gap-1">
            <EtatApi compact />
            <Reglages compact />
          </div>
        </header>

        <main
          key={page}
          className="page-entree mx-auto w-full max-w-[84rem] flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-10"
        >
          {children}
        </main>

        <footer className="mx-auto hidden w-full max-w-[84rem] px-4 pb-8 sm:px-6 lg:block lg:px-10">
          <p className="max-w-[90ch] border-t border-border pt-4 text-[0.75rem] leading-relaxed text-muted-foreground">
            {t.nav.footerNote}
          </p>
        </footer>
      </div>

      {/* ---------- onglets du bas (< lg) ---------- */}
      <nav
        aria-label={t.nav.mobileMenu}
        ref={navMobile}
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-border bg-background/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <IndicateurGlissant
          conteneur={navMobile}
          cle={page}
          axe="x"
          className="top-0 left-0 h-0.5 rounded-full bg-primary"
        />
        {tous.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-current={page === id ? "page" : undefined}
            className="onglet-mobile"
          >
            <Icon size={21} weight={page === id ? "fill" : "regular"} />
            <span className="max-w-full truncate px-0.5">{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
