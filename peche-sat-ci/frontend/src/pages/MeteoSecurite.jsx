import { useEffect, useState } from "react";
import { CircleNotch, ShieldCheck, Warning, Wind } from "@phosphor-icons/react";

import { listerZones, obtenirScore } from "@/api/client";
import { useApp } from "@/context/AppContext";
import { mesure } from "@/lib/format";
import Reveal from "@/components/Reveal";
import DecisionBadge from "@/components/DecisionBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const VIGILANCE = 7;
const DANGER = 10;

function verdictVent(vent, t) {
  if (vent == null) return { libelle: t.meteo.verdictNone, jeton: "var(--statut-neutre)" };
  if (vent >= DANGER) return { libelle: t.meteo.verdictDanger, jeton: "var(--statut-evitez)" };
  if (vent >= VIGILANCE) return { libelle: t.meteo.verdictCaution, jeton: "var(--statut-attendez)" };
  return { libelle: t.meteo.verdictSafe, jeton: "var(--statut-partez)" };
}

function beaufortForce(ms) {
  if (ms == null) return "--";
  if (ms < 0.5) return "0";
  if (ms < 1.6) return "1";
  if (ms < 3.4) return "2";
  if (ms < 5.5) return "3";
  if (ms < 8.0) return "4";
  if (ms < 10.8) return "5";
  if (ms < 13.9) return "6";
  return "7+";
}

export default function MeteoSecurite() {
  const { lang, t } = useApp();
  const [zones, setZones] = useState(null);
  const [choix, setChoix] = useState("");
  const [etat, setEtat] = useState({});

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
      setEtat({ erreur: err.response?.data?.detail || t.meteo.readError });
    }
  }

  const s = etat.score;
  const v = verdictVent(s?.vent_m_s, t);

  return (
    <div className="space-y-7">
      <Reveal>
        <h1 className="text-[clamp(1.6rem,3vw,2.2rem)]">{t.meteo.title}</h1>
        <p className="mt-3 max-w-[62ch] text-sm text-muted-foreground">
          {t.meteo.subtitle}
        </p>
      </Reveal>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Reveal delay={0.05} className="lg:col-span-7">
          <Card className="h-full rounded-xl">
            <CardContent className="space-y-5 p-5">
              <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
                {t.meteo.readHeading}
              </p>
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[200px] flex-1">
                  <label className="etiquette" htmlFor="zone-vent">
                    {t.meteo.zoneLabel}
                  </label>
                  <Select value={choix} onValueChange={setChoix}>
                    <SelectTrigger id="zone-vent" className="w-full">
                      <SelectValue placeholder={t.meteo.zonePlaceholder} />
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
                  {t.meteo.readBtn}
                </Button>
              </div>

              {etat.erreur && <p className="alerte alerte-erreur">{etat.erreur}</p>}

              {s && (
                <div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-border pt-5">
                  <div>
                    <p className="font-mono text-[0.64rem] tracking-[0.12em] text-muted-foreground uppercase">
                      {t.meteo.surfaceWind}
                    </p>
                    <p className="mt-1 text-[2rem] leading-none font-semibold tabular-nums">
                      {mesure(s.vent_m_s, "m/s", 1, lang)}
                    </p>
                    <p className="mt-1.5 font-mono text-xs text-muted-foreground">
                      {t.meteo.beaufortLabel} : {beaufortForce(s.vent_m_s)}
                    </p>
                  </div>

                  <div
                    className="flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-medium"
                    style={{
                      color: v.jeton,
                      borderColor: `color-mix(in oklch, ${v.jeton} 42%, transparent)`,
                      background: `color-mix(in oklch, ${v.jeton} 12%, var(--card))`,
                    }}
                  >
                    {s.vent_m_s >= VIGILANCE ? (
                      <Warning size={17} weight="fill" />
                    ) : (
                      <ShieldCheck size={17} weight="fill" />
                    )}
                    <span>{v.libelle}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </Reveal>

        <Reveal delay={0.1} className="lg:col-span-5">
          <Card className="h-full rounded-xl">
            <CardContent className="space-y-4 p-5">
              <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
                {t.meteo.thresholdsTitle}
              </p>
              <div className="space-y-3">
                {t.meteo.thresholds.map((row) => {
                  const decKey =
                    row.status === "GO" || row.status === "PARTEZ"
                      ? "PARTEZ"
                      : row.status === "WAIT" || row.status === "ATTENDEZ"
                        ? "ATTENDEZ"
                        : "EVITEZ";
                  return (
                    <div
                      key={row.range}
                      className="rounded-lg border border-border bg-background/50 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-semibold text-foreground">
                          {row.range} ({row.beaufort})
                        </span>
                        <DecisionBadge valeur={decKey} taille="sm" />
                      </div>
                      <p className="mt-1.5 text-xs text-muted-foreground">{row.note}</p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </Reveal>
      </div>

      <Reveal delay={0.15}>
        <Card className="rounded-xl">
          <CardContent className="space-y-2.5 p-5">
            <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
              {t.meteo.integrationEyebrow}
            </p>
            <h2 className="text-[1.15rem]">{t.meteo.integrationTitle}</h2>
            <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground">
              {t.meteo.integrationBody}
            </p>
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}
