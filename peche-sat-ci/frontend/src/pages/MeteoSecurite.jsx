import { useEffect, useState } from "react";
import { CircleNotch, Wind, Warning, ShieldCheck } from "@phosphor-icons/react";

import { listerZones, obtenirScore } from "@/api/client";
import { mesure } from "@/lib/format";
import Reveal from "@/components/Reveal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Seuils repris tels quels de gee_service.py côté moteur.
const VIGILANCE = 7; // m/s
const DANGER = 10; // m/s

function verdictVent(vent) {
  if (vent == null) return { libelle: "Vent non lu", jeton: "var(--statut-neutre)" };
  if (vent >= DANGER)
    return {
      libelle: "Mer dangereuse pour une pirogue",
      jeton: "var(--statut-evitez)",
    };
  if (vent >= VIGILANCE)
    return { libelle: "Vigilance, vérifiez avant de partir loin", jeton: "var(--statut-attendez)" };
  return { libelle: "Mer praticable", jeton: "var(--statut-partez)" };
}

export default function MeteoSecurite() {
  const [zones, setZones] = useState(null);
  const [choix, setChoix] = useState("");
  const [etat, setEtat] = useState({}); // {chargement, score, erreur}

  useEffect(() => {
    listerZones()
      .then((z) => {
        setZones(z);
        if (z.length) setChoix(z[0].cle);
      })
      .catch(() => setZones([]));
  }, []);

  async function lire() {
    const zone = zones?.find((z) => z.cle === choix);
    if (!zone) return;
    setEtat({ chargement: true });
    try {
      const score = await obtenirScore(zone.latitude, zone.longitude, zone.libelle);
      setEtat({ score });
    } catch (err) {
      setEtat({ erreur: err.response?.data?.detail || "Lecture indisponible." });
    }
  }

  const s = etat.score;
  const v = verdictVent(s?.vent_m_s);

  return (
    <div className="space-y-7">
      <Reveal>
        <h1 className="text-[clamp(1.6rem,3vw,2.2rem)]">
          Le vent d'abord. Une pirogue ne discute pas avec la mer.
        </h1>
        <p className="mt-3 max-w-[60ch] text-sm text-muted-foreground">
          Un vent fort fait passer la décision à Évitez, quelle que soit la productivité.
          Vigilance à partir de {VIGILANCE} m/s, danger à partir de {DANGER} m/s.
        </p>
      </Reveal>

      <Reveal delay={0.05}>
        <Card>
          <CardContent className="space-y-4 p-5">
            <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
              Lecture du vent
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[200px] flex-1">
                <label className="etiquette" htmlFor="zone-vent">
                  Zone
                </label>
                <Select value={choix} onValueChange={setChoix}>
                  <SelectTrigger id="zone-vent" className="w-full">
                    <SelectValue placeholder="Choisir une zone" />
                  </SelectTrigger>
                  <SelectContent>
                    {(zones || []).map((z) => (
                      <SelectItem key={z.cle} value={z.cle}>
                        {z.libelle}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={lire} disabled={etat.chargement || !choix}>
                {etat.chargement ? <CircleNotch className="animate-spin" /> : <Wind />}
                Lire le vent
              </Button>
            </div>

            {etat.erreur && <p className="alerte alerte-erreur">{etat.erreur}</p>}

            {s && (
              <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-border pt-4">
                <div>
                  <p className="font-mono text-[0.64rem] tracking-[0.12em] text-muted-foreground uppercase">
                    Vent de surface
                  </p>
                  <p className="mt-1 text-[1.8rem] leading-none font-semibold tabular-nums">
                    {mesure(s.vent_m_s, "m/s", 1)}
                  </p>
                </div>
                <div
                  className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
                  style={{
                    color: v.jeton,
                    borderColor: `color-mix(in oklch, ${v.jeton} 42%, transparent)`,
                    background: `color-mix(in oklch, ${v.jeton} 12%, var(--card))`,
                  }}
                >
                  {s.vent_m_s >= VIGILANCE ? (
                    <Warning size={16} weight="fill" />
                  ) : (
                    <ShieldCheck size={16} weight="fill" />
                  )}
                  {v.libelle}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </Reveal>

      <Reveal delay={0.1}>
        <Card>
          <CardContent className="space-y-3 p-5">
            <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
              À brancher
            </p>
            <h2 className="text-[1.15rem]">Prévisions 5 jours et alertes tempête</h2>
            <p className="max-w-[62ch] text-sm text-muted-foreground">
              Le moteur lit aujourd'hui le vent à l'instant présent (analyse NOAA GFS). La
              prévision glissante sur cinq jours et le panneau d'alertes tempête
              demandent une source dédiée (bulletin météo-marine officiel). Cet écran est
              prêt à les recevoir ; rien n'est simulé en attendant.
            </p>
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}
