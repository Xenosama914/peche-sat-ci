import { useEffect, useState } from "react";
import { Alarm } from "@phosphor-icons/react";
import { toast } from "sonner";

import { listerPecheurs, obtenirApercuZones, rafraichirZones } from "@/api/client";
import { useApp } from "@/context/AppContext";
import { nombre } from "@/lib/format";
import { decisionLabel } from "@/lib/statut";
import Reveal from "@/components/Reveal";
import EnTete from "@/components/EnTete";
import Indicateurs, { Indicateur } from "@/components/Indicateurs";
import CarteScore from "@/components/CarteScore";
import PanneauScore from "@/components/PanneauScore";
import RechercheZones from "@/components/RechercheZones";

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
      <EnTete titre={t.accueil.title} sousTitre={t.accueil.subtitle} />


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
              hauteur={560}
            />
          </div>
          <div className="lg:col-span-4">
            <PanneauScore score={score} zones={apercu} onPortFocus={setPortFocus} />
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.2}>
        <Indicateurs>
          <Indicateur
            label={t.accueil.kpiFishermen}
            valeur={actifs == null ? "--" : nombre(actifs, 0, lang)}
            note={
              flotte
                ? t.accueil.kpiFishermenSub.replace("{n}", nombre(flotte.length, 0, lang))
                : null
            }
          />
          <Indicateur
            label={t.accueil.kpiFavorable}
            valeur={apercu.length ? nombre(nbPropices, 0, lang) : "--"}
            ton={apercu.length && nbPropices > 0 ? "statut-partez" : null}
            note={
              apercu.length
                ? t.accueil.kpiFavorableSub.replace("{n}", nombre(apercu.length, 0, lang))
                : t.accueil.kpiFavorableEmpty
            }
          />
          <Indicateur
            label={t.accueil.kpiLastProbe}
            valeur={score ? score.score : "--"}
            note={score ? decisionLabel(score.decision, t) : t.accueil.kpiLastProbeEmpty}
          />
          <Indicateur
            label={t.accueil.kpiDispatch}
            valeur="03:30"
            icone={Alarm}
            ton="soleil"
            note={t.accueil.kpiDispatchSub}
          />
        </Indicateurs>
      </Reveal>
    </div>
  );
}
