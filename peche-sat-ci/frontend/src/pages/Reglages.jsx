import { LockSimple } from "@phosphor-icons/react";

import Reveal from "@/components/Reveal";
import { Card, CardContent } from "@/components/ui/card";

// Valeurs reprises telles quelles du moteur (app/gee_service.py, app/sms_service.py).
// En lecture seule : les rendre modifiables demande un point d'entrée de
// configuration côté API, qui n'existe pas encore. Rien n'est simulé.
const SEUILS = [
  { label: "Chlorophylle, eau productive", valeur: "≥ 0,50 mg/m³", note: "Score productivité maximal" },
  { label: "Chlorophylle, eau moyenne", valeur: "≥ 0,15 mg/m³", note: "Score productivité intermédiaire" },
  { label: "Vent, vigilance", valeur: "7 m/s", note: "La décision passe à Attendez" },
  { label: "Vent, danger", valeur: "10 m/s", note: "La décision passe à Évitez" },
];

const GABARIT_SMS = "PECHE-SAT CI - {zone}: {decision}. {message}";

export default function Reglages() {
  return (
    <div className="space-y-7">
      <Reveal>
        <h1 className="text-[clamp(1.6rem,3vw,2.2rem)]">Les règles qui décident du message.</h1>
        <p className="mt-3 max-w-[60ch] text-sm text-muted-foreground">
          Ce que le moteur applique aujourd'hui, tel quel. La modification en ligne
          arrivera avec un point d'entrée de configuration dédié.
        </p>
      </Reveal>

      <Reveal delay={0.05}>
        <Card>
          <CardContent className="p-5">
            <div className="mb-4 flex items-center gap-2">
              <LockSimple size={15} className="text-muted-foreground" />
              <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
                Seuils d'alerte, lecture seule
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SEUILS.map((s) => (
                <div key={s.label} className="rounded-md border border-border p-4">
                  <p className="text-[0.8rem] text-muted-foreground">{s.label}</p>
                  <p className="mt-1 font-mono text-[1.3rem] tabular-nums">{s.valeur}</p>
                  <p className="mt-1 text-[0.72rem] text-muted-foreground">{s.note}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </Reveal>

      <Reveal delay={0.1}>
        <Card>
          <CardContent className="p-5">
            <div className="mb-4 flex items-center gap-2">
              <LockSimple size={15} className="text-muted-foreground" />
              <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
                Gabarit du SMS, lecture seule
              </p>
            </div>
            <pre className="overflow-x-auto rounded-md border border-border bg-background/60 p-4 font-mono text-[0.82rem] text-foreground">
              {GABARIT_SMS}
            </pre>
            <p className="mt-3 text-[0.8rem] text-muted-foreground">
              Un seul segment de 160 caractères. Au-delà, le moteur coupe et ajoute un
              point de suite. Les variables entre accolades sont remplies au moment de
              l'envoi.
            </p>
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}
