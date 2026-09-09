import { useEffect, useState } from "react";
import { Alarm } from "@phosphor-icons/react";

import { listerPecheurs } from "@/api/client";
import { nombre } from "@/lib/format";
import Reveal from "@/components/Reveal";
import CarteScore from "@/components/CarteScore";
import PanneauScore from "@/components/PanneauScore";

function Tuile({ label, valeur, note }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="font-mono text-[0.64rem] tracking-[0.12em] text-muted-foreground uppercase">
        {label}
      </p>
      <p className="mt-2 text-[1.9rem] leading-none font-semibold tabular-nums tracking-[-0.02em]">
        {valeur}
      </p>
      {note && <p className="mt-2 text-[0.72rem] text-muted-foreground">{note}</p>}
    </div>
  );
}

export default function Accueil({ score, onScore }) {
  const [flotte, setFlotte] = useState(null);

  useEffect(() => {
    listerPecheurs()
      .then(setFlotte)
      .catch(() => setFlotte([]));
  }, []);

  const actifs = flotte?.filter((p) => p.statut === "actif").length ?? null;
  const zones = flotte
    ? new Set(flotte.map((p) => p.zone_rattachement).filter(Boolean)).size
    : null;

  return (
    <div className="space-y-7">
      <Reveal>
        <h1 className="text-[clamp(1.6rem,3vw,2.2rem)]">
          Sondez une zone avant de faire partir quelqu'un.
        </h1>
        <p className="mt-3 max-w-[60ch] text-sm text-muted-foreground">
          La carte lit la couleur de l'eau et le vent au point choisi. L'envoi matinal, lui,
          part seul chaque matin vers les pêcheurs inscrits.
        </p>
      </Reveal>

      <Reveal delay={0.05}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tuile
            label="Pêcheurs actifs"
            valeur={actifs == null ? "--" : nombre(actifs)}
            note={flotte ? `${nombre(flotte.length)} inscrits au total` : null}
          />
          <Tuile
            label="Zones de la flotte"
            valeur={zones == null ? "--" : nombre(zones)}
            note="Sites de débarquement rattachés"
          />
          <Tuile
            label="Dernière sonde"
            valeur={score ? score.score : "--"}
            note={score ? score.decision : "Aucune zone sondée"}
          />
          <div className="flex flex-col justify-between rounded-lg border border-border bg-card p-4">
            <p className="font-mono text-[0.64rem] tracking-[0.12em] text-muted-foreground uppercase">
              Envoi matinal
            </p>
            <div className="mt-2 flex items-center gap-2">
              <Alarm size={20} className="text-primary" />
              <span className="font-mono text-[0.95rem] tabular-nums">05:30</span>
            </div>
            <p className="mt-2 text-[0.72rem] text-muted-foreground">
              Heure d'Abidjan, automatique
            </p>
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.1}>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <CarteScore onScore={onScore} />
          </div>
          <PanneauScore score={score} />
        </div>
      </Reveal>
    </div>
  );
}
