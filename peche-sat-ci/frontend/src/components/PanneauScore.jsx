import { CloudFog, StackSimple, Warning } from "@phosphor-icons/react";

import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import BoutonEcoute from "@/components/BoutonEcoute";
import DecisionBadge from "@/components/DecisionBadge";
import { mesure, joursDepuis } from "@/lib/format";

// Ce que le pêcheur reçoit vraiment : le SMS clair renvoyé par le moteur, ou à
// défaut une phrase reconstruite.
function messagePecheur(score) {
  if (!score) return "";
  return score.sms_simple || `Pêche-Sat CI. ${score.zone}. ${score.decision}.`;
}

const SEUIL_ANCIEN_JOURS = 30;

function Ligne({ libelle, valeur }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <span className="font-mono text-[0.68rem] tracking-[0.08em] text-muted-foreground uppercase">
        {libelle}
      </span>
      <span className="font-mono text-[0.9rem] tabular-nums">{valeur}</span>
    </div>
  );
}

// Le résultat d'une lecture de la mer. Placeholder, chargement et résultat :
// les trois états sont ici, aucun n'est laissé au hasard.
export default function PanneauScore({ score, chargement, erreur }) {
  const ageChlA = score ? joursDepuis(score.donnees_du) : null;
  const chlADepassee = ageChlA != null && ageChlA > SEUIL_ANCIEN_JOURS;

  return (
    <Card>
      <CardContent className="p-5">
        <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
          Résultat
        </p>

        {erreur && (
          <p className="alerte alerte-erreur mt-3">{erreur}</p>
        )}

        {!erreur && chargement && (
          <div className="mt-4 space-y-3">
            <div className="h-6 w-28 animate-pulse rounded bg-secondary" />
            <div className="h-12 w-24 animate-pulse rounded bg-secondary" />
            <div className="h-16 w-full animate-pulse rounded bg-secondary" />
          </div>
        )}

        {!erreur && !chargement && !score && (
          <p className="mt-3 text-sm text-muted-foreground">
            Aucune zone sondée. Cliquez un point en mer sur la carte, la lecture s'affiche ici.
          </p>
        )}

        {!erreur && !chargement && score && (
          <div className="mt-3 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <DecisionBadge valeur={score.decision} />
              <span
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/60 px-2 py-1 font-mono text-[0.64rem] tracking-[0.06em] text-muted-foreground uppercase"
                title="Score fusionné : couleur de l'eau (Chl-a), front thermique (gradient SST), relief du fond (bathymétrie) et vent."
              >
                <StackSimple size={12} weight="bold" />
                Fusion multi-source
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-[2.6rem] leading-none font-semibold tabular-nums tracking-[-0.02em]">
                {score.score}
              </span>
              <span className="font-mono text-[0.7rem] tracking-[0.12em] text-muted-foreground">
                / 100
              </span>
            </div>

            <p className="text-sm text-muted-foreground">{score.message}</p>

            <div className="rounded-md border border-border bg-background/60 p-3">
              <p className="font-mono text-[0.6rem] tracking-[0.1em] text-muted-foreground uppercase">
                SMS envoyé au pêcheur
              </p>
              <p className="mt-1.5 font-mono text-[0.82rem] text-foreground">
                {messagePecheur(score)}
              </p>
              <div className="mt-2">
                <BoutonEcoute texte={messagePecheur(score)} size="sm" />
              </div>
            </div>

            {score.couche_optique === false && (
              <div className="alerte alerte-attente">
                <CloudFog size={16} className="mt-0.5 shrink-0" />
                <span>
                  Couche optique (couleur de l'eau) masquée par les nuages. Le
                  score s'appuie sur la bathymétrie et le vent, qui restent
                  lisibles. Il ne disparaît pas, il se dégrade.
                </span>
              </div>
            )}

            <Separator />

            <div className="divide-y divide-border">
              <Ligne libelle="Chlorophylle" valeur={mesure(score.chlorophylle_mg_m3, "mg/m³", 2)} />
              <Ligne libelle="Température" valeur={mesure(score.sst_celsius, "°C", 1)} />
              <Ligne
                libelle="Front thermique"
                valeur={score.front_thermique || "--"}
              />
              <Ligne
                libelle="Fond (bathymétrie)"
                valeur={
                  score.profondeur_m == null
                    ? "--"
                    : `${mesure(score.profondeur_m, "m", 0)} · ${score.sur_plateau || ""}`
                }
              />
              <Ligne libelle="Vent" valeur={mesure(score.vent_m_s, "m/s", 1)} />
            </div>

            {chlADepassee && (
              <div className="alerte alerte-attente">
                <Warning size={16} className="mt-0.5 shrink-0" />
                <span>
                  Chlorophylle ancienne de {ageChlA} jours (capteur non réactualisé depuis
                  le {score.donnees_du}). Le vent et la température restent à jour.
                </span>
              </div>
            )}

            <div className="space-y-0.5 font-mono text-[0.68rem] tracking-[0.06em] text-muted-foreground uppercase">
              {score.donnees_du && <p>Chlorophylle : donnée du {score.donnees_du}</p>}
              {score.sst_du && <p>Température : donnée du {score.sst_du}</p>}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
