import { useEffect, useState } from "react";
import { CircleNotch, Waves } from "@phosphor-icons/react";

import { listerZones, obtenirScore } from "@/api/client";
import { mesure } from "@/lib/format";
import Reveal from "@/components/Reveal";
import DecisionBadge from "@/components/DecisionBadge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function SortiesReco() {
  const [zones, setZones] = useState(null);
  const [erreurZones, setErreurZones] = useState(null);
  const [resultats, setResultats] = useState({}); // cle -> {chargement, score, erreur}
  const [toutEnCours, setToutEnCours] = useState(false);

  useEffect(() => {
    listerZones()
      .then(setZones)
      .catch(() => setErreurZones("Impossible de charger la liste des zones."));
  }, []);

  async function sonder(zone) {
    setResultats((r) => ({ ...r, [zone.cle]: { chargement: true } }));
    try {
      const score = await obtenirScore(zone.latitude, zone.longitude, zone.libelle);
      setResultats((r) => ({ ...r, [zone.cle]: { score } }));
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
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {zones.map((zone) => {
                  const etat = resultats[zone.cle] || {};
                  const s = etat.score;
                  return (
                    <TableRow key={zone.cle}>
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

      <Reveal delay={0.1}>
        <p className="font-mono text-[0.7rem] leading-relaxed text-muted-foreground">
          Chl-a en mg/m³, SST en °C, vent en m/s. L'envoi groupé par zone est le rôle de
          l'envoi matinal automatique ; ici la lecture est à la demande.
        </p>
      </Reveal>
    </div>
  );
}
