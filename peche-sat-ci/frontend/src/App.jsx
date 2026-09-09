import { useState } from "react";

import Layout from "@/components/Layout";
import Accueil from "@/pages/Accueil";
import SortiesReco from "@/pages/SortiesReco";
import MeteoSecurite from "@/pages/MeteoSecurite";
import Flotte from "@/pages/Flotte";
import EspaceCooperative from "@/pages/EspaceCooperative";
import Reglages from "@/pages/Reglages";

export default function App() {
  const [page, setPage] = useState("accueil");
  // La dernière zone sondée sur la carte, partagée avec l'envoi manuel de la Flotte.
  const [score, setScore] = useState(null);

  return (
    <Layout page={page} onNavigate={setPage}>
      {page === "accueil" && <Accueil score={score} onScore={setScore} />}
      {page === "sorties" && <SortiesReco />}
      {page === "meteo" && <MeteoSecurite />}
      {page === "flotte" && <Flotte score={score} />}
      {page === "cooperative" && <EspaceCooperative />}
      {page === "reglages" && <Reglages />}
    </Layout>
  );
}
