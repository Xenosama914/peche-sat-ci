import { useEffect, useState } from "react";

import { setApiModeListener } from "@/api/client";
import { AppProvider, useApp } from "@/context/AppContext";
import Layout from "@/components/Layout";
import Accueil from "@/pages/Accueil";
import SortiesReco from "@/pages/SortiesReco";
import MeteoSecurite from "@/pages/MeteoSecurite";
import Flotte from "@/pages/Flotte";
import EspaceCooperative from "@/pages/EspaceCooperative";
import Reglages from "@/pages/Reglages";

const VALID_PAGES = new Set([
  "accueil",
  "sorties",
  "meteo",
  "flotte",
  "cooperative",
  "reglages",
]);

function readInitialPage() {
  const hash = window.location.hash.replace(/^#/, "");
  return VALID_PAGES.has(hash) ? hash : "accueil";
}

function AppShell() {
  const { setApiMode } = useApp();
  const [page, setPage] = useState(readInitialPage);
  const [score, setScore] = useState(null);

  useEffect(() => {
    setApiModeListener(setApiMode);
    return () => setApiModeListener(null);
  }, [setApiMode]);

  useEffect(() => {
    const onHash = () => {
      const next = readInitialPage();
      setPage(next);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  function navigate(nextPage) {
    setPage(nextPage);
    if (window.location.hash !== `#${nextPage}`) {
      window.history.replaceState(null, "", `#${nextPage}`);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <Layout page={page} onNavigate={navigate}>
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
