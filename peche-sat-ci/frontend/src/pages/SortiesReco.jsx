import { useEffect, useState } from "react";
import { CircleNotch, StackSimple, Waves, X } from "@phosphor-icons/react";

import { listerZones, obtenirConfianceZones, obtenirScore } from "@/api/client";
import { mesure } from "@/lib/format";
import { enPhraseVocale } from "@/lib/vocal";
import Reveal from "@/components/Reveal";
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

// Indice de confiance terrain : part pondérée de bons retours pêcheurs sur la
// zone (30-45 j). Ce n'est pas un modèle, c'est l'agrégation des réponses SMS.
function JaugeConfiance({ indice, retours }) {
  if (!retours) {
    return <span className="font-mono text-[0.72rem] text-muted-foreground">aucun retour</span>;
  }
  const jeton =
    indice >= 60
      ? "var(--statut-partez)"
      : indice >= 30
        ? "var(--statut-attendez)"
        : "var(--statut-evitez)";
  return (
    <div className="flex items-center justify-end gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full" style={{ width: `${indice}%`, background: jeton }} />
      </div>
      <span className="font-mono text-[0.8rem] tabular-nums" style={{ color: jeton }}>
        {indice}
      </span>
      <span className="font-mono text-[0.64rem] text-muted-foreground tabular-nums">
        ({retours})
      </span>
    </div>
  );
}

// Panneau de détail d'une zone sondée : la lecture fusionnée en entier, plus une
// grande jauge d'indice de confiance terrain.
function PanneauDetailZone({ zone, score, conf, onFermer }) {
  const indice = conf?.indice_confiance ?? 0;
  const retours = conf?.retours ?? 0;
  const jeton =
    indice >= 60
      ? "var(--statut-partez)"
      : indice >= 30
        ? "var(--statut-attendez)"
        : "var(--statut-evitez)";

  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[1.1rem]">{zone.libelle}</h3>
            <DecisionBadge valeur={score.decision} taille="sm" />
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/60 px-2 py-1 font-mono text-[0.62rem] tracking-[0.06em] text-muted-foreground uppercase">
              <StackSimple size={12} weight="bold" />
              Fusion multi-source
            </span>
          </div>
          <button
            type="button"
            onClick={onFermer}
            className="text-muted-foreground hover:text-foreground"
            aria-label="Fermer le détail"
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-[1fr_auto]">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
            {[
              ["Score", `${score.score} / 100`],
              ["Chlorophylle", mesure(score.chlorophylle_mg_m3, "mg/m³", 2)],
              ["Température", mesure(score.sst_celsius, "°C", 1)],
              ["Vent", mesure(score.vent_m_s, "m/s", 1)],
              ["Front thermique", score.front_thermique || "--"],
              [
                "Fond (bathymétrie)",
                score.profondeur_m == null
                  ? "--"
                  : `${mesure(score.profondeur_m, "m", 0)} · ${score.sur_plateau || ""}`,
              ],
              ["Depuis la côte", `${score.distance_cote_km ?? "?"} km ${score.direction_cote ?? ""}`],
              ["SMS clair", score.sms_simple || "--"],
              ["SMS codé", smsCode(score)],
            ].map(([k, v]) => (
              <div key={k}>
                <p className="font-mono text-[0.6rem] tracking-[0.1em] text-muted-foreground uppercase">
                  {k}
                </p>
                <p className="mt-1 font-mono text-[0.86rem] tabular-nums">{v}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border p-4">
            <p className="font-mono text-[0.58rem] tracking-[0.1em] text-muted-foreground uppercase">
              Indice de confiance terrain
            </p>
            <div
              className="text-[2.4rem] leading-none font-semibold tabular-nums"
              style={{ color: retours ? jeton : "var(--muted-foreground)" }}
            >
              {retours ? indice : "--"}
            </div>
            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full"
                style={{ width: `${retours ? indice : 0}%`, background: jeton }}
              />
            </div>
            <p className="text-center text-[0.68rem] text-muted-foreground">
              {retours
                ? `${retours} retour${retours > 1 ? "s" : ""} pêcheur pondéré${
                    retours > 1 ? "s" : ""
                  } par la récence`
                : "aucun retour pêcheur sur cette zone"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <BoutonEcoute texte={enPhraseVocale(score.sms_simple || score.message)} size="sm" />
          <span className="font-mono text-[0.7rem] text-muted-foreground">
            reçu par le pêcheur : « {score.sms_simple || score.message} »
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function SortiesReco() {
  const [zones, setZones] = useState(null);
  const [erreurZones, setErreurZones] = useState(null);
  const [resultats, setResultats] = useState({}); // cle -> {chargement, score, erreur}
  const [confiance, setConfiance] = useState({}); // cle -> {indice_confiance, retours}
  const [detailCle, setDetailCle] = useState(null);
  const [toutEnCours, setToutEnCours] = useState(false);

  useEffect(() => {
    listerZones()
      .then(setZones)
      .catch(() => setErreurZones("Impossible de charger la liste des zones."));
    obtenirConfianceZones()
      .then((liste) =>
        setConfiance(Object.fromEntries(liste.map((z) => [z.cle, z]))),
      )
      .catch(() => {});
  }, []);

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
          erreur: err.response?.data?.detail || "Lecture satellite indisponible.",
        },
      }));
      return null;
    }
  }

  async function sonderTout() {
    if (!zones) return;
    setToutEnCours(true);
    // Séquentiel : l'appel Google Earth Engine est lent et sous quota, on ne
    // lance pas huit lectures d'un coup.
    for (const zone of zones) {
      await sonder(zone);
    }
    setToutEnCours(false);
  }

  return (
    <div className="space-y-7">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[clamp(1.6rem,3vw,2.2rem)]">
              La mer, zone par zone, ce matin.
            </h1>
            <p className="mt-3 max-w-[58ch] text-sm text-muted-foreground">
              Une lecture par site de débarquement. C'est la même lecture que reçoit
              chaque pêcheur de la zone dans son SMS du matin.
            </p>
          </div>
          <Button onClick={sonderTout} disabled={toutEnCours || !zones}>
            {toutEnCours ? (
              <CircleNotch className="animate-spin" />
            ) : (
              <Waves weight="regular" />
            )}
            Sonder toutes les zones
          </Button>
        </div>
      </Reveal>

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
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Zone</TableHead>
                  <TableHead>Décision</TableHead>
                  <TableHead className="text-right">Score</TableHead>
                  <TableHead className="text-right">Chl-a</TableHead>
                  <TableHead className="text-right">SST</TableHead>
                  <TableHead className="text-right">Vent</TableHead>
                  <TableHead className="text-right">Confiance terrain</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {zones.map((zone) => {
                  const etat = resultats[zone.cle] || {};
                  const s = etat.score;
                  return (
                    <TableRow
                      key={zone.cle}
                      onClick={() => s && setDetailCle(zone.cle)}
                      data-state={detailCle === zone.cle ? "selected" : undefined}
                      className={s ? "cursor-pointer" : undefined}
                    >
                      <TableCell className="font-medium text-foreground">
                        {zone.libelle}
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
                      <TableCell className="text-right font-mono text-[0.8rem] tabular-nums text-muted-foreground">
                        {s ? mesure(s.chlorophylle_mg_m3, "", 2) : "--"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-[0.8rem] tabular-nums text-muted-foreground">
                        {s ? mesure(s.sst_celsius, "", 1) : "--"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-[0.8rem] tabular-nums text-muted-foreground">
                        {s ? mesure(s.vent_m_s, "", 1) : "--"}
                      </TableCell>
                      <TableCell className="text-right">
                        <JaugeConfiance
                          indice={confiance[zone.cle]?.indice_confiance ?? 0}
                          retours={confiance[zone.cle]?.retours ?? 0}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => sonder(zone)}
                          disabled={etat.chargement || toutEnCours}
                        >
                          {etat.chargement ? (
                            <CircleNotch className="animate-spin" />
                          ) : s ? (
                            "Re-sonder"
                          ) : (
                            "Sonder"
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
          <PanneauDetailZone
            zone={zones.find((z) => z.cle === detailCle)}
            score={resultats[detailCle].score}
            conf={confiance[detailCle]}
            onFermer={() => setDetailCle(null)}
          />
        </Reveal>
      )}

      <Reveal delay={0.1}>
        <p className="font-mono text-[0.7rem] leading-relaxed text-muted-foreground">
          Chl-a en mg/m³, SST en °C, vent en m/s. « Confiance terrain » : part
          pondérée de bons retours pêcheurs sur la zone (entre parenthèses, le
          nombre de retours reçus) — pas un modèle, l'agrégation des réponses SMS.
          L'envoi groupé par zone est le rôle de l'envoi matinal automatique ; ici
          la lecture est à la demande.
        </p>
      </Reveal>
    </div>
  );
}
