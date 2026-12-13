import { useState } from "react";

import { useApp } from "@/context/AppContext";
import Reveal from "@/components/Reveal";
import BandeauDemo from "@/components/BandeauDemo";
import EnTete from "@/components/EnTete";
import EnvoiSMS from "@/components/EnvoiSMS";
import FormulaireInscription from "@/components/FormulaireInscription";
import ListePecheurs from "@/components/ListePecheurs";

export default function Flotte() {
  const { t } = useApp();
  const [pecheurSelectionne, setPecheurSelectionne] = useState(null);
  const [rafraichir, setRafraichir] = useState(0);

  return (
    <div className="space-y-7">
      <EnTete titre={t.flotte.title} sousTitre={t.flotte.subtitle} />
      <BandeauDemo />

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
