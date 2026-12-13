import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  Alarm,
  ArrowLeft,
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
import { VITRINE } from "@/i18n/vitrine";
import Marque from "@/components/Marque";
import IndicateurGlissant from "@/components/IndicateurGlissant";
import { basculerAvecTransition } from "@/lib/motion";

/* Envoi matinal : 03:30 à Abidjan (UTC+0, sans heure d'été). */
function minutesAvantEnvoi(maintenant) {
  const cible = new Date(maintenant);
  cible.setUTCHours(3, 30, 0, 0);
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

function useOnglets(t) {
  return [
    { id: "accueil", label: t.nav.accueil, icon: Compass },
    { id: "sorties", label: t.nav.sorties, icon: FishSimple },
    { id: "meteo", label: t.nav.meteo, icon: Wind },
    { id: "flotte", label: t.nav.flotte, icon: UsersThree, groupe: true },
    { id: "cooperative", label: t.nav.cooperative, icon: ChartLineUp },
    { id: "reglages", label: t.nav.reglages, icon: GearSix, groupe: true },
  ];
}

function EtatApi() {
  const { apiMode, t } = useApp();
  const [checking, setChecking] = useState(false);
  const live = apiMode === "live";
  return (
    <button
      type="button"
      onClick={async () => {
        setChecking(true);
        await verifierSante();
        setChecking(false);
      }}
      title={live ? t.nav.liveApi : t.nav.reconnect}
      className="inline-flex h-9 items-center gap-2 rounded-full px-2.5 text-[0.8rem] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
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
      <span className="hidden xl:inline">{live ? t.nav.liveApi : t.nav.demoMode}</span>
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
    <span
      title={t.nav.nextDispatch}
      className="hidden h-9 items-center gap-2 rounded-full px-3 text-[0.8rem] md:inline-flex"
      style={{ background: "var(--soleil-sur)", color: "color-mix(in oklab, var(--soleil) 80%, var(--foreground))" }}
    >
      <Alarm size={15} weight="fill" style={{ color: "var(--soleil)" }} />
      <span className="font-mono font-medium tabular-nums">03:30</span>
      <span className="hidden tabular-nums opacity-80 lg:inline">{delai}</span>
    </span>
  );
}

function Commandes() {
  const { lang, toggleLang, theme, toggleTheme, t } = useApp();
  const btn =
    "inline-flex h-9 items-center justify-center rounded-full text-foreground/75 transition-colors hover:bg-secondary hover:text-foreground";
  return (
    <>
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
    </>
  );
}

export default function Layout({ page, onNavigate, children }) {
  const { lang, t } = useApp();
  const v = VITRINE[lang] || VITRINE.fr;
  const onglets = useOnglets(t);
  const navHaut = useRef(null);
  const navBas = useRef(null);

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-background/88 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[90rem] items-center gap-4 px-4 sm:px-6 lg:px-8">
          <a href="#haut" className="group flex shrink-0 items-center gap-2.5" title={v.nav.site}>
            <Marque taille={30} />
            <span className="hidden leading-tight sm:block">
              <span className="block text-[0.95rem] font-semibold tracking-[-0.01em]">Pêche-Sat CI</span>
              <span className="flex items-center gap-1 text-[0.72rem] text-muted-foreground transition-colors group-hover:text-foreground">
                <ArrowLeft size={11} />
                {v.nav.site}
              </span>
            </span>
          </a>

          <nav
            ref={navHaut}
            aria-label={t.nav.mobileMenu}
            className="relative mx-auto hidden items-center gap-0.5 rounded-full bg-secondary/80 p-1 ring-1 ring-border lg:flex"
          >
            <IndicateurGlissant
              conteneur={navHaut}
              cle={`${page}-${lang}`}
              axe="x"
              className="top-1 bottom-1 left-0 rounded-full bg-card shadow-[0_1px_2px_oklch(0.4_0.05_220/0.1),0_4px_12px_-4px_oklch(0.4_0.06_220/0.2)]"
            />
            {onglets.map(({ id, label, icon: Icon, groupe }) => (
              <span key={id} className="contents">
                {groupe && <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />}
                <button
                  type="button"
                  onClick={() => onNavigate(id)}
                  aria-current={page === id ? "page" : undefined}
                  className="onglet-haut"
                >
                  <Icon size={17} weight={page === id ? "fill" : "regular"} />
                  <span>{label}</span>
                </button>
              </span>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <ProchainEnvoi />
            <EtatApi />
            <Commandes />
          </div>
        </div>
      </header>

      <main
        key={page}
        className="page-entree mx-auto w-full max-w-[90rem] flex-1 px-4 pt-7 pb-28 sm:px-6 lg:px-8 lg:pt-10 lg:pb-12"
      >
        {children}
      </main>

      <footer className="mx-auto hidden w-full max-w-[90rem] px-4 pb-8 sm:px-6 lg:block lg:px-8">
        <p className="max-w-[90ch] border-t border-border pt-4 text-[0.75rem] leading-relaxed text-muted-foreground">
          {t.nav.footerNote}
        </p>
      </footer>

      {/* onglets du bas (< lg) */}
      <nav
        ref={navBas}
        aria-label={t.nav.mobileMenu}
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-border bg-background/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <IndicateurGlissant conteneur={navBas} cle={page} axe="x" className="top-0 left-0 h-0.5 rounded-full bg-primary" />
        {onglets.map(({ id, label, icon: Icon }) => (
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
