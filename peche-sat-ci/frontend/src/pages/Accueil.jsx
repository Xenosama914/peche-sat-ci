import { useEffect, useState } from "react";
import { Alarm } from "@phosphor-icons/react";
import { toast } from "sonner";

import { listerPecheurs, obtenirApercuZones, rafraichirZones } from "@/api/client";
import { nombre } from "@/lib/format";
import Reveal from "@/components/Reveal";
import CarteScore from "@/components/CarteScore";
import PanneauScore from "@/components/PanneauScore";
import RechercheZones from "@/components/RechercheZones";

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
  const [apercu, setApercu] = useState([]);
  const [calculeLe, setCalculeLe] = useState(null);
  const [portFocus, setPortFocus] = useState(null);
  const [propices, setPropices] = useState(false);
  const [rafraichissement, setRafraichissement] = useState(false);

  function appliquer(a) {
    setApercu(a.zones);
    setCalculeLe(a.calcule_le);
    setRafraichissement(Boolean(a.rafraichissement));
    return a;
  }

  useEffect(() => {
    listerPecheurs()
      .then(setFlotte)
      .catch(() => setFlotte([]));
    obtenirApercuZones().then(appliquer).catch(() => {});
  }, []);

  // Pendant un rafraîchissement (tâche de fond côté moteur, ~2 min), on interroge
  // l'aperçu jusqu'à ce qu'il repasse à `rafraichissement: false`.
  useEffect(() => {
    if (!rafraichissement) return;
    const debut = Date.now();
    const t = setInterval(async () => {
      try {
        const a = appliquer(await obtenirApercuZones());
        if (!a.rafraichissement || Date.now() - debut > 240_000) {
          clearInterval(t);
          const verts = a.zones.filter((z) => z.decision === "PARTEZ").length;
          toast.success("Zones relues", {
            description: `${verts} zone${verts > 1 ? "s" : ""} propice${verts > 1 ? "s" : ""} à la pêche aujourd'hui.`,
          });
        }
      } catch {
        /* on retentera au prochain tick */
      }
    }, 10_000);
    return () => clearInterval(t);
  }, [rafraichissement]);

  async function rafraichir() {
    setRafraichissement(true);
    try {
      appliquer(await rafraichirZones());
    } catch {
      setRafraichissement(false);
      toast.error("La lecture des zones n'a pas pu démarrer. Réessayez.");
    }
  }

  const actifs = flotte?.filter((p) => p.statut === "actif").length ?? null;
  const zonesFlotte = flotte
    ? new Set(flotte.map((p) => p.zone_rattachement).filter(Boolean)).size
    : null;
  const nbPropices = apercu.filter((z) => z.decision === "PARTEZ").length;

  return (
    <div className="space-y-7">
      <Reveal>
        <h1 className="text-[clamp(1.6rem,3vw,2.2rem)]">
          Sondez une zone avant de faire partir quelqu'un.
        </h1>
        <p className="mt-3 max-w-[60ch] text-sm text-muted-foreground">
          La carte montre tous les ports : en vert, les zones où la pêche est propice
          aujourd'hui. Cherchez un port, ou cliquez un point en mer pour une lecture fraîche.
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
            label="Zones propices"
            valeur={apercu.length ? nombre(nbPropices) : "--"}
            note={apercu.length ? `sur ${nombre(apercu.length)} ports suivis` : "Lecture des zones à lancer"}
          />
          <Tuile
            label="Dernière sonde"
            valeur={score ? score.score : "--"}
            note={score ? score.decision : "Aucun point sondé"}
          />
          <div
            className="flex flex-col justify-between rounded-lg border p-4"
            style={{
              borderColor: "color-mix(in oklch, var(--soleil) 30%, transparent)",
              background: "var(--soleil-sur)",
            }}
          >
            <p className="font-mono text-[0.64rem] tracking-[0.12em] uppercase" style={{ color: "var(--soleil)" }}>
              Envoi matinal
            </p>
            <div className="mt-2 flex items-center gap-2">
              <Alarm size={20} weight="fill" style={{ color: "var(--soleil)" }} />
              <span className="text-[1.5rem] leading-none font-semibold tabular-nums tracking-[-0.02em]">
                03:30
              </span>
            </div>
            <p className="mt-2 text-[0.72rem] text-muted-foreground">
              Heure d'Abidjan, automatique
            </p>
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.1}>
        <RechercheZones
          zones={apercu}
          calculeLe={calculeLe}
          portFocus={portFocus}
          onPortFocus={setPortFocus}
          propices={propices}
          onPropices={setPropices}
          onRafraichir={rafraichir}
          rafraichissement={rafraichissement}
        />
      </Reveal>

      <Reveal delay={0.15}>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <CarteScore
              onScore={onScore}
              zones={apercu}
              portFocus={portFocus}
              propicesUniquement={propices}
            />
          </div>
          <PanneauScore score={score} />
        </div>
      </Reveal>
    </div>
  );
}
