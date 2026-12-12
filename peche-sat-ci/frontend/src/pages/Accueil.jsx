import { useEffect, useState } from "react";
import { Alarm } from "@phosphor-icons/react";
import { toast } from "sonner";

import { listerPecheurs, obtenirApercuZones, rafraichirZones } from "@/api/client";
import { useApp } from "@/context/AppContext";
import { nombre } from "@/lib/format";
import { decisionLabel } from "@/lib/statut";
import Reveal from "@/components/Reveal";
import CarteScore from "@/components/CarteScore";
import PanneauScore from "@/components/PanneauScore";
import RechercheZones from "@/components/RechercheZones";

function Tuile({ label, valeur, note }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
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
  const { lang, t } = useApp();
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

  useEffect(() => {
    if (!rafraichissement) return;
    const debut = Date.now();
    const timer = setInterval(async () => {
      try {
        const a = appliquer(await obtenirApercuZones());
        if (!a.rafraichissement || Date.now() - debut > 240_000) {
          clearInterval(timer);
          const verts = a.zones.filter((z) => z.decision === "PARTEZ").length;
          toast.success(t.accueil.zonesRefreshedTitle, {
            description: t.accueil.zonesRefreshedDesc.replace("{n}", verts),
          });
        }
      } catch {
        /* retry on next tick */
      }
    }, 10_000);
    return () => clearInterval(timer);
  }, [rafraichissement, t]);

  async function rafraichir() {
    setRafraichissement(true);
    try {
      appliquer(await rafraichirZones());
    } catch {
      setRafraichissement(false);
      toast.error(t.accueil.zonesRefreshError);
    }
  }

  const actifs = flotte?.filter((p) => p.statut === "actif").length ?? null;
  const nbPropices = apercu.filter((z) => z.decision === "PARTEZ").length;

  return (
    <div className="space-y-7">
      <Reveal>
        <p className="font-mono text-[0.7rem] tracking-[0.16em] text-primary uppercase">
          {t.accueil.eyebrow}
        </p>
        <h1 className="mt-2 text-[clamp(1.65rem,3vw,2.35rem)]">
          {t.accueil.title}
        </h1>
        <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
          {t.accueil.subtitle}
        </p>
      </Reveal>

      <Reveal delay={0.05}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tuile
            label={t.accueil.kpiFishermen}
            valeur={actifs == null ? "--" : nombre(actifs, 0, lang)}
            note={
              flotte
                ? t.accueil.kpiFishermenSub.replace("{n}", nombre(flotte.length, 0, lang))
                : null
            }
          />
          <Tuile
            label={t.accueil.kpiFavorable}
            valeur={apercu.length ? nombre(nbPropices, 0, lang) : "--"}
            note={
              apercu.length
                ? t.accueil.kpiFavorableSub.replace("{n}", nombre(apercu.length, 0, lang))
                : t.accueil.kpiFavorableEmpty
            }
          />
          <Tuile
            label={t.accueil.kpiLastProbe}
            valeur={score ? score.score : "--"}
            note={
              score
                ? decisionLabel(score.decision, t)
                : t.accueil.kpiLastProbeEmpty
            }
          />
          <div
            className="flex flex-col justify-between rounded-xl border p-4"
            style={{
              borderColor: "color-mix(in oklch, var(--soleil) 32%, transparent)",
              background: "var(--soleil-sur)",
            }}
          >
            <p
              className="font-mono text-[0.64rem] tracking-[0.12em] uppercase"
              style={{ color: "var(--soleil)" }}
            >
              {t.accueil.kpiDispatch}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <Alarm size={20} weight="fill" style={{ color: "var(--soleil)" }} />
              <span className="text-[1.5rem] leading-none font-semibold tabular-nums tracking-[-0.02em]">
                03:30
              </span>
            </div>
            <p className="mt-2 text-[0.72rem] text-muted-foreground">
              {t.accueil.kpiDispatchSub}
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
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <CarteScore
              onScore={onScore}
              zones={apercu}
              portFocus={portFocus}
              propicesUniquement={propices}
            />
          </div>
          <div className="lg:col-span-4">
            <PanneauScore score={score} />
          </div>
        </div>
      </Reveal>
    </div>
  );
}
