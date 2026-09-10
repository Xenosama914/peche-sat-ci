import { useState } from "react";

import Reveal from "@/components/Reveal";
import EnvoiSMS from "@/components/EnvoiSMS";
import FormulaireInscription from "@/components/FormulaireInscription";
import ListePecheurs from "@/components/ListePecheurs";

export default function Flotte() {
  const [pecheurSelectionne, setPecheurSelectionne] = useState(null);
  const [rafraichir, setRafraichir] = useState(0);

  return (
    <div className="space-y-7">
      <Reveal>
        <h1 className="text-[clamp(1.6rem,3vw,2.2rem)]">Qui reçoit le message, et où il sort.</h1>
        <p className="mt-3 max-w-[58ch] text-sm text-muted-foreground">
          Chaque pêcheur inscrit reçoit son mot chaque matin. Vous pouvez aussi en
          prévenir un maintenant : cliquez sa ligne dans la liste, choisissez la zone,
          envoyez.
        </p>
      </Reveal>

      <Reveal delay={0.05}>
        <FormulaireInscription onInscrit={() => setRafraichir((n) => n + 1)} />
      </Reveal>

      <Reveal delay={0.1}>
        <ListePecheurs
          rafraichir={rafraichir}
          pecheurSelectionneId={pecheurSelectionne?.id}
          onSelectionner={setPecheurSelectionne}
        />
      </Reveal>

      <Reveal delay={0.15}>
        <EnvoiSMS pecheur={pecheurSelectionne} />
      </Reveal>
    </div>
  );
}
