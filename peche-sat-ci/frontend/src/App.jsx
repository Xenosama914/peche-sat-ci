import { lazy, Suspense, useEffect, useState } from "react";

import { setApiModeListener } from "@/api/client";
import { AppProvider, useApp } from "@/context/AppContext";
import Layout from "@/components/Layout";
import Accueil from "@/pages/Accueil";
import SortiesReco from "@/pages/SortiesReco";
import MeteoSecurite from "@/pages/MeteoSecurite";
import Flotte from "@/pages/Flotte";
import EspaceCooperative from "@/pages/EspaceCooperative";
import Reglages from "@/pages/Reglages";

const Vitrine = lazy(() => import("@/vitrine/Vitrine"));

/* Un seul site, routé par le hash (les hébergeurs statiques et les aperçus
   n'acceptent que lui) :
     - #carte, #sorties, #meteo, #flotte, #cooperative, #reglages : l'espace
     - tout le reste (#prix, #marche, #inscription, vide…) : le site public */
const PAGES_ESPACE = {
  carte: "accueil",
  accueil: "accueil", // ancien lien, toujours accepté
  sorties: "sorties",
  meteo: "meteo",
  flotte: "flotte",
  cooperative: "cooperative",
  reglages: "reglages",
};
const HASH_DE_PAGE = { accueil: "carte" };

function lireRoute() {
  const hash = window.location.hash.replace(/^#/, "");
  const page = PAGES_ESPACE[hash];
  return page ? { mode: "espace", page } : { mode: "site", ancre: hash || null };
}

function AppShell() {
  const { setApiMode } = useApp();
  const [route, setRoute] = useState(lireRoute);
  const [score, setScore] = useState(null);

  useEffect(() => {
    setApiModeListener(setApiMode);
    return () => setApiModeListener(null);
  }, [setApiMode]);

  useEffect(() => {
    const onHash = () => setRoute(lireRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const changeDeMode = (suivant) => suivant.mode !== route.mode;

  function naviguer(page) {
    const suivant = { mode: "espace", page };
    const hash = `#${HASH_DE_PAGE[page] || page}`;
    const instantane = changeDeMode(suivant);
    setRoute(suivant);
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
    window.scrollTo({ top: 0, behavior: instantane ? "instant" : "smooth" });
  }

  if (route.mode === "site") {
    return (
      <Suspense fallback={<div className="min-h-[100dvh] bg-[oklch(0.16_0.02_245)]" />}>
        <Vitrine ancre={route.ancre} onEspace={() => naviguer("accueil")} />
      </Suspense>
    );
  }

  const { page } = route;
  return (
    <Layout page={page} onNavigate={naviguer}>
      {page === "accueil" && <Accueil score={score} onScore={setScore} />}
      {page === "sorties" && <SortiesReco />}
      {page === "meteo" && <MeteoSecurite />}
      {page === "flotte" && <Flotte score={score} />}
      {page === "cooperative" && <EspaceCooperative />}
      {page === "reglages" && <Reglages />}
    </Layout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
