import { useEffect, useMemo, useRef, useState } from "react";
import { CircleNotch, StackSimple, Waves, X } from "@phosphor-icons/react";

import { listerZones, obtenirConfianceZones, obtenirScore } from "@/api/client";
import { useApp } from "@/context/AppContext";
import { mesure } from "@/lib/format";
import { enPhraseVocale } from "@/lib/vocal";
import Reveal from "@/components/Reveal";
import EnTete from "@/components/EnTete";
import BoutonEcoute from "@/components/BoutonEcoute";
import DecisionBadge from "@/components/DecisionBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const COULEUR_CODE = { PARTEZ: "V", ATTENDEZ: "O", EVITEZ: "R" };

function smsCode(s) {
  return `PECHE-SAT: ${s.distance_cote_km ?? "?"} ${s.direction_cote ?? "?"} ${
    COULEUR_CODE[s.decision] ?? "-"
  }`;
}

function JaugeConfiance({ indice, retours, t }) {
  if (!retours) {
    return (
      <span className="font-mono text-[0.72rem] text-muted-foreground">
        {t.sorties.noFeedback}
      </span>
    );
  }
  const jeton =
    indice >= 60
      ? "var(--statut-partez)"
      : indice >= 30
        ? "var(--statut-attendez)"
        : "var(--statut-evitez)";
  return (
    <div className="inline-flex items-center justify-end gap-2">
      <span
        className="font-mono text-[0.82rem] font-semibold tabular-nums"
        style={{ color: jeton }}
      >
        {indice}%
      </span>
      <span className="font-mono text-[0.68rem] text-muted-foreground tabular-nums">
        ({retours})
      </span>
    </div>
  );
}

function PanneauDetailZone({ zone, score, conf, onFermer, lang, t }) {
  const indice = conf?.indice_confiance ?? 0;
  const retours = conf?.retours ?? 0;
  const jeton =
    indice >= 60
      ? "var(--statut-partez)"
      : indice >= 30
        ? "var(--statut-attendez)"
        : "var(--statut-evitez)";

  return (
    <Card className="rounded-xl">
      <CardContent className="space-y-5 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[1.1rem]">{zone.libelle}</h3>
            <DecisionBadge valeur={score.decision} taille="sm" />
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/60 px-2 py-1 text-muted-foreground text-[0.75rem]">
              <StackSimple size={12} weight="bold" />
              {t.map.fusionBadge}
            </span>
          </div>
          <button
            type="button"
            onClick={onFermer}
            className="text-muted-foreground hover:text-foreground"
            aria-label={t.sorties.closeDetail}
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-[1fr_auto]">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
            {[
              [t.sorties.colScore, `${score.score} / 100`],
              [t.scorePanel.chla, mesure(score.chlorophylle_mg_m3, "mg/m3", 2, lang)],
              [t.scorePanel.sst, mesure(score.sst_celsius, "°C", 1, lang)],
              [t.sorties.colWind, mesure(score.vent_m_s, "m/s", 1, lang)],
              [t.scorePanel.front, score.front_thermique || "--"],
              [
                t.scorePanel.depth,
                score.profondeur_m == null
                  ? "--"
                  : `${mesure(score.profondeur_m, "m", 0, lang)} (${score.sur_plateau || ""})`,
              ],
              [
                t.sorties.detailFromCoast,
                `${score.distance_cote_km ?? "?"} km ${score.direction_cote ?? ""}`,
              ],
              [t.sorties.detailSmsClear, score.sms_simple || "--"],
              [t.sorties.detailSmsCode, smsCode(score)],
            ].map(([k, v]) => (
              <div key={k}>
                <p className="text-muted-foreground text-[0.75rem]">
                  {k}
                </p>
                <p className="mt-1 font-mono text-[0.84rem] tabular-nums">{v}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border p-4">
            <p className="text-muted-foreground text-[0.75rem]">
              {t.sorties.detailConfidenceTitle}
            </p>
            <div
              className="text-[2.4rem] leading-none font-semibold tabular-nums"
              style={{ color: retours ? jeton : "var(--muted-foreground)" }}
            >
              {retours ? `${indice}%` : "--"}
            </div>
            <p className="text-center text-[0.68rem] text-muted-foreground">
              {retours
                ? t.sorties.detailFeedbackCount.replace("{n}", retours)
                : t.sorties.detailNoFeedback}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
          <BoutonEcoute texte={enPhraseVocale(score.sms_simple || score.message, t)} size="sm" />
          <span className="font-mono text-[0.72rem] text-muted-foreground">
            {t.sorties.detailReceived} "{score.sms_simple || score.message}"
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function SortiesReco() {
  const { lang, t } = useApp();
  const [zones, setZones] = useState(null);
  const [regionFilter, setRegionFilter] = useState("all");
  const [erreurZones, setErreurZones] = useState(null);
  const [resultats, setResultats] = useState({});
  const [confiance, setConfiance] = useState({});
  const [detailCle, setDetailCle] = useState(null);
  const refDetail = useRef(null);

  // Le panneau de détail s'ouvre sous le tableau : on l'amène à l'écran.
  useEffect(() => {
    if (!detailCle || !refDetail.current) return;
    const reduit = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    refDetail.current.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "nearest" });
  }, [detailCle]);
  const [toutEnCours, setToutEnCours] = useState(false);

  useEffect(() => {
    listerZones()
      .then((list) => {
        setZones(list);
        const preloaded = {};
        for (const z of list) {
          if (z.decision) preloaded[z.cle] = { score: z };
        }
        if (Object.keys(preloaded).length) setResultats(preloaded);
      })
      .catch(() => setErreurZones(t.sorties.loadError));
    obtenirConfianceZones()
      .then((liste) =>
        setConfiance(Object.fromEntries(liste.map((z) => [z.cle, z])))
      )
      .catch(() => {});
  }, [t.sorties.loadError]);

  const regions = useMemo(() => {
    if (!zones) return [];
    return [...new Set(zones.map((z) => z.region).filter(Boolean))];
  }, [zones]);

  const visibleZones = useMemo(() => {
    if (!zones) return [];
    if (regionFilter === "all") return zones;
    return zones.filter((z) => z.region === regionFilter);
  }, [zones, regionFilter]);

  async function sonder(zone) {
    setResultats((r) => ({ ...r, [zone.cle]: { chargement: true } }));
    try {
      const score = await obtenirScore(zone.latitude, zone.longitude, zone.libelle);
      setResultats((r) => ({ ...r, [zone.cle]: { score } }));
      setDetailCle(zone.cle);
      return score;
    } catch (err) {
      setResultats((r) => ({
        ...r,
        [zone.cle]: {
          erreur: err.response?.data?.detail || t.sorties.probeError,
        },
      }));
      return null;
    }
  }

  async function sonderTout() {
    if (!zones) return;
    setToutEnCours(true);
    for (const zone of visibleZones) {
      await sonder(zone);
    }
    setToutEnCours(false);
  }

  return (
    <div className="space-y-6">
      <EnTete
        titre={t.sorties.title}
        sousTitre={t.sorties.subtitle}
        actions={
          <Button onClick={sonderTout} disabled={toutEnCours || !zones}>
            {toutEnCours ? <CircleNotch className="animate-spin" /> : <Waves weight="regular" />}
            {toutEnCours ? t.sorties.probingAll : t.sorties.probeAll}
          </Button>
        }
      />

      {regions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRegionFilter("all")}
            className={`rounded-full px-3.5 py-1.5 text-[0.8125rem] font-medium transition-colors ${
              regionFilter === "all"
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.sorties.allRegions}
          </button>
          {regions.map((reg) => (
            <button
              key={reg}
              type="button"
              onClick={() => setRegionFilter(reg)}
              className={`rounded-full px-3.5 py-1.5 text-[0.8125rem] font-medium transition-colors ${
                regionFilter === reg
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {reg}
            </button>
          ))}
        </div>
      )}

      <Reveal delay={0.05}>
        {erreurZones && <p className="alerte alerte-erreur">{erreurZones}</p>}

        {!erreurZones && !zones && (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-md bg-card" />
            ))}
          </div>
        )}

        {zones && (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.sorties.colZone}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t.sorties.colRegion}</TableHead>
                  <TableHead>{t.sorties.colDecision}</TableHead>
                  <TableHead className="text-right">{t.sorties.colScore}</TableHead>
                  <TableHead className="text-right">{t.sorties.colChla}</TableHead>
                  <TableHead className="text-right">{t.sorties.colSst}</TableHead>
                  <TableHead className="text-right">{t.sorties.colWind}</TableHead>
                  <TableHead className="text-right">{t.sorties.colConfidence}</TableHead>
                  <TableHead className="text-right">{t.sorties.colAction}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleZones.map((zone, i) => {
                  const etat = resultats[zone.cle] || {};
                  const s = etat.score;
                  return (
                    <TableRow
                      key={zone.cle}
                      style={{ "--i": i }}
                      onClick={() => s && setDetailCle(zone.cle)}
                      data-state={detailCle === zone.cle ? "selected" : undefined}
                      className={s ? "cursor-pointer" : undefined}
                    >
                      <TableCell className="font-medium text-foreground">
                        {zone.libelle}
                      </TableCell>
                      <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                        {zone.region}
                      </TableCell>
                      <TableCell>
                        {s ? (
                          <DecisionBadge valeur={s.decision} taille="sm" />
                        ) : etat.erreur ? (
                          <span className="text-xs text-destructive">{etat.erreur}</span>
                        ) : (
                          <span className="text-xs text-muted-foreground">--</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {s ? s.score : "--"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-[0.8rem] text-muted-foreground tabular-nums">
                        {s ? mesure(s.chlorophylle_mg_m3, "", 2, lang) : "--"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-[0.8rem] text-muted-foreground tabular-nums">
                        {s ? mesure(s.sst_celsius, "", 1, lang) : "--"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-[0.8rem] text-muted-foreground tabular-nums">
                        {s ? mesure(s.vent_m_s, "", 1, lang) : "--"}
                      </TableCell>
                      <TableCell className="text-right">
                        <JaugeConfiance
                          indice={confiance[zone.cle]?.indice_confiance ?? 0}
                          retours={confiance[zone.cle]?.retours ?? 0}
                          t={t}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            sonder(zone);
                          }}
                          disabled={etat.chargement || toutEnCours}
                        >
                          {etat.chargement ? (
                            <CircleNotch className="animate-spin" />
                          ) : s ? (
                            t.sorties.reprobe
                          ) : (
                            t.sorties.probe
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Reveal>

      {zones && detailCle && resultats[detailCle]?.score && (
        <Reveal delay={0.05}>
          <div ref={refDetail} className="scroll-mb-24 lg:scroll-mb-6">
            <PanneauDetailZone
              zone={zones.find((z) => z.cle === detailCle)}
              score={resultats[detailCle].score}
              conf={confiance[detailCle]}
              onFermer={() => setDetailCle(null)}
              lang={lang}
              t={t}
            />
          </div>
        </Reveal>
      )}

      <Reveal delay={0.1}>
        <p className="font-mono text-[0.72rem] leading-relaxed text-muted-foreground">
          {t.sorties.footnote}
        </p>
      </Reveal>
    </div>
  );
}
