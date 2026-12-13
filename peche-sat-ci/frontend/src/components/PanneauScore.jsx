import { CloudFog, StackSimple, Warning } from "@phosphor-icons/react";

import { useApp } from "@/context/AppContext";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import BoutonEcoute from "@/components/BoutonEcoute";
import DecisionBadge from "@/components/DecisionBadge";
import ScoreAnime from "@/components/ScoreAnime";
import { decision } from "@/lib/statut";
import { joursDepuis, mesure } from "@/lib/format";

function messagePecheur(score) {
  if (!score) return "";
  return score.sms_simple || `Pêche-Sat CI. ${score.zone}. ${score.decision}.`;
}

const SEUIL_ANCIEN_JOURS = 30;

function Ligne({ libelle, valeur }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <span className="text-muted-foreground text-[0.75rem]">
        {libelle}
      </span>
      <span className="font-mono text-[0.9rem] tabular-nums">{valeur}</span>
    </div>
  );
}

export default function PanneauScore({ score, chargement, erreur }) {
  const { lang, t } = useApp();
  const ageChlA = score ? joursDepuis(score.donnees_du) : null;
  const chlADepassee = ageChlA != null && ageChlA > SEUIL_ANCIEN_JOURS;

  return (
    <Card className="h-full rounded-xl shadow-[var(--ombre-panneau)]">
      <CardContent className="p-5">
        <p className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
          {t.scorePanel.heading}
        </p>

        {erreur && <p className="alerte alerte-erreur mt-3">{erreur}</p>}

        {!erreur && chargement && (
          <div className="mt-4 space-y-3">
            <div className="h-6 w-28 animate-pulse rounded bg-secondary" />
            <div className="h-12 w-24 animate-pulse rounded bg-secondary" />
            <div className="h-16 w-full animate-pulse rounded bg-secondary" />
          </div>
        )}

        {!erreur && !chargement && !score && (
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {t.scorePanel.empty}
          </p>
        )}

        {!erreur && !chargement && score && (
          <div className="mt-3 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <DecisionBadge valeur={score.decision} />
              <span
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/60 px-2 py-1 text-muted-foreground text-[0.75rem]"
                title={t.map.fusionTitle}
              >
                <StackSimple size={12} weight="bold" />
                {t.map.fusionBadge}
              </span>
            </div>

            <ScoreAnime valeur={score.score} couleur={decision(score.decision).jeton} />

            <p className="text-sm text-muted-foreground">{score.message}</p>

            <div className="rounded-lg border border-border bg-background/60 p-3">
              <p className="text-muted-foreground text-[0.75rem]">
                {t.scorePanel.smsLabel}
              </p>
              <p className="mt-1.5 font-mono text-[0.82rem] text-foreground">
                {messagePecheur(score)}
              </p>
              <div className="mt-2.5">
                <BoutonEcoute texte={messagePecheur(score)} size="sm" />
              </div>
            </div>

            {score.couche_optique === false && (
              <div className="alerte alerte-attente">
                <CloudFog size={16} className="mt-0.5 shrink-0" />
                <span>{t.scorePanel.cloudAlert}</span>
              </div>
            )}

            <Separator />

            <div className="divide-y divide-border">
              <Ligne
                libelle={t.scorePanel.chla}
                valeur={mesure(score.chlorophylle_mg_m3, "mg/m3", 2, lang)}
              />
              <Ligne
                libelle={t.scorePanel.sst}
                valeur={mesure(score.sst_celsius, "°C", 1, lang)}
              />
              <Ligne
                libelle={t.scorePanel.front}
                valeur={score.front_thermique || "--"}
              />
              <Ligne
                libelle={t.scorePanel.depth}
                valeur={
                  score.profondeur_m == null
                    ? "--"
                    : `${mesure(score.profondeur_m, "m", 0, lang)} (${score.sur_plateau || ""})`
                }
              />
              <Ligne
                libelle={t.scorePanel.wind}
                valeur={mesure(score.vent_m_s, "m/s", 1, lang)}
              />
            </div>

            {chlADepassee && (
              <div className="alerte alerte-attente">
                <Warning size={16} className="mt-0.5 shrink-0" />
                <span>
                  {t.scorePanel.oldChlaAlert
                    .replace("{days}", ageChlA)
                    .replace("{date}", score.donnees_du)}
                </span>
              </div>
            )}

            <div className="space-y-0.5 text-muted-foreground text-[0.75rem]">
              {score.donnees_du && (
                <p>{t.scorePanel.chlaDate.replace("{date}", score.donnees_du)}</p>
              )}
              {score.sst_du && (
                <p>{t.scorePanel.sstDate.replace("{date}", score.sst_du)}</p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
