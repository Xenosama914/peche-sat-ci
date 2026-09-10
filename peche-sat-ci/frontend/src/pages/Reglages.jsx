import { useEffect, useState } from "react";
import { CircleNotch, LockSimple, Waveform } from "@phosphor-icons/react";
import { toast } from "sonner";

import { enregistrerParametres, obtenirParametres } from "@/api/client";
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

// Valeurs reprises telles quelles du moteur (app/gee_service.py, app/sms_service.py).
// En lecture seule : les rendre modifiables demande un point d'entrée de
// configuration côté API, qui n'existe pas encore. Rien n'est simulé.
const SEUILS = [
  { label: "Chlorophylle, eau productive", valeur: "≥ 0,50 mg/m³", note: "Score productivité maximal" },
  { label: "Chlorophylle, eau moyenne", valeur: "≥ 0,15 mg/m³", note: "Score productivité intermédiaire" },
  { label: "Front thermique marqué", valeur: "gradient ≥ 0,35", note: "Bonus productivité (poisson fourrage)" },
  { label: "Cœur du plateau continental", valeur: "15 à 120 m", note: "Bonus productivité (fond exploitable)" },
  { label: "Vent, vigilance", valeur: "7 m/s", note: "La décision passe à Attendez" },
  { label: "Vent, danger", valeur: "10 m/s", note: "La décision passe à Évitez" },
];

const GABARIT_SMS = `Message clair : PECHE-SAT [COULEUR]. {port}. {phrase courte}
  ex. PECHE-SAT VERT. Jacqueville. Vous pouvez pecher. La mer est calme.

Message codé : PECHE-SAT: {distance} {cap} {V|O|R}
  ex. PECHE-SAT: 8 SO V  (8 km au sud-ouest, feu vert)`;

const LANGUES = [
  { valeur: "francais", libelle: "Français" },
  { valeur: "nouchi", libelle: "Nouchi (registre parlé)" },
  { valeur: "fante", libelle: "Fanté (à valider par un locuteur)" },
];

const FORMATS = [
  { valeur: "complet", libelle: "Message clair (phrase courte, mots simples)" },
  { valeur: "code", libelle: "Codé très court (« 8 SO V », < 30 caractères)" },
];

function Bascule({ actif, onChange, id }) {
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={actif}
      onClick={() => onChange(!actif)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
        actif ? "border-primary bg-primary/30" : "border-border bg-secondary"
      }`}
    >
      <span
        className={`inline-block size-4 rounded-full bg-foreground transition-transform ${
          actif ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

function CanalMessage() {
  const [langue, setLangue] = useState("francais");
  const [format, setFormat] = useState("complet");
  const [vocal, setVocal] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    obtenirParametres()
      .then((p) => {
        setLangue(p.langue_sms);
        setFormat(p.format_sms);
        setVocal(p.canal === "voix");
      })
      .catch(() => {})
      .finally(() => setChargement(false));
  }, []);

  async function enregistrer() {
    setEnvoi(true);
    try {
      const p = await enregistrerParametres({
        langue_sms: langue,
        format_sms: format,
        canal: vocal ? "voix" : "sms",
      });
      setLangue(p.langue_sms);
      setFormat(p.format_sms);
      setVocal(p.canal === "voix");
      toast.success("Réglage enregistré", {
        description: `Envoi en ${p.canal === "voix" ? "vocal (IVR)" : "SMS"}, format ${
          p.format_sms
        }, langue ${p.langue_sms}.`,
      });
    } catch {
      toast.error("Impossible d'enregistrer le réglage.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <div className="flex items-center gap-2">
          <Waveform size={15} className="text-primary" />
          <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
            Langue et canal du message
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid gap-2">
            <label className="etiquette" htmlFor="langue-sms">
              Langue du SMS
            </label>
            <Select value={langue} onValueChange={setLangue} disabled={chargement}>
              <SelectTrigger id="langue-sms" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUES.map((l) => (
                  <SelectItem key={l.valeur} value={l.valeur}>
                    {l.libelle}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[0.72rem] text-muted-foreground">
              Nouchi : français simplifié, non ambigu. Fanté : le corps reste en
              français tant qu'un locuteur n'a pas validé les formulations.
            </p>
          </div>

          <div className="grid gap-2">
            <label className="etiquette" htmlFor="format-sms">
              Format du message
            </label>
            <Select value={format} onValueChange={setFormat} disabled={chargement}>
              <SelectTrigger id="format-sms" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FORMATS.map((f) => (
                  <SelectItem key={f.valeur} value={f.valeur}>
                    {f.libelle}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[0.72rem] text-muted-foreground">
              Clair : « PECHE-SAT ROUGE. Jacqueville. Ne partez pas. La mer est
              dangereuse. » — mot de couleur en tête, puis un ordre simple.
              Codé : « PECHE-SAT: 8 SO V », une grille apprise une fois.
            </p>
          </div>

          <div className="grid gap-2">
            <span className="etiquette">Format de l'alerte</span>
            <div className="flex items-center gap-3 pt-1">
              <Bascule id="canal-vocal" actif={vocal} onChange={setVocal} />
              <label htmlFor="canal-vocal" className="text-sm">
                Envoyer en vocal (IVR) plutôt qu'en SMS
              </label>
            </div>
            <p className="text-[0.72rem] text-muted-foreground">
              Pour un pêcheur qui ne lit pas. Nécessite un numéro appelant
              Africa's Talking provisionné ; sinon le message vocal est préparé
              sans appel.
            </p>
          </div>
        </div>

        <Button onClick={enregistrer} disabled={envoi || chargement}>
          {envoi && <CircleNotch className="animate-spin" />}
          Enregistrer
        </Button>
      </CardContent>
    </Card>
  );
}

export default function Reglages() {
  return (
    <div className="space-y-7">
      <Reveal>
        <h1 className="text-[clamp(1.6rem,3vw,2.2rem)]">Les règles qui décident du message.</h1>
        <p className="mt-3 max-w-[60ch] text-sm text-muted-foreground">
          La langue et le canal se règlent ici et sont pris en compte au prochain
          envoi matinal. Les seuils du moteur, eux, restent en lecture seule.
        </p>
      </Reveal>

      <Reveal delay={0.05}>
        <CanalMessage />
      </Reveal>

      <Reveal delay={0.1}>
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

      <Reveal delay={0.15}>
        <Card>
          <CardContent className="p-5">
            <div className="mb-4 flex items-center gap-2">
              <LockSimple size={15} className="text-muted-foreground" />
              <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
                Gabarit du SMS, lecture seule
              </p>
            </div>
            <pre className="overflow-x-auto rounded-md border border-border bg-secondary/60 p-4 font-mono text-[0.78rem] leading-relaxed text-foreground">
              {GABARIT_SMS}
            </pre>
            <p className="mt-3 text-[0.8rem] text-muted-foreground">
              Sans accent, un seul segment de 160 caractères (le moteur coupe au-delà).
              Le mot de couleur en tête sert de repère, y compris à voix haute. Les
              variables entre accolades sont remplies au moment de l'envoi.
            </p>
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}
