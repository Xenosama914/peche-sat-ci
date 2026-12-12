import { useEffect, useState } from "react";
import { CircleNotch, LockSimple, Waveform } from "@phosphor-icons/react";
import { toast } from "sonner";

import { enregistrerParametres, obtenirParametres } from "@/api/client";
import { useApp } from "@/context/AppContext";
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

function previewTemplate(langue, format, vocal) {
  if (format === "code") {
    return vocal
      ? "[IVR] Pêche-Sat CI. 8 kilomètres vers le Sud-Ouest. Feu vert."
      : "PECHE-SAT: 8 SO V";
  }
  if (langue === "nouchi") {
    return "PECHE-SAT VERT. Jacqueville. L'eau est claire, vous pouvez sortir.";
  }
  return "PECHE-SAT VERT. Jacqueville. Vous pouvez pecher. La mer est calme.";
}

function CanalMessage() {
  const { t } = useApp();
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
      toast.success(t.reglages.savedTitle, {
        description: t.reglages.savedDesc
          .replace("{canal}", p.canal === "voix" ? "IVR" : "SMS")
          .replace("{format}", p.format_sms)
          .replace("{langue}", p.langue_sms),
      });
    } catch {
      toast.error(t.reglages.saveError);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Card className="rounded-xl">
      <CardContent className="space-y-5 p-5">
        <div className="flex items-center gap-2">
          <Waveform size={16} className="text-primary" />
          <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
            {t.reglages.channelHeading}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid gap-2">
            <label className="etiquette" htmlFor="langue-sms">
              {t.reglages.smsLangLabel}
            </label>
            <Select value={langue} onValueChange={setLangue} disabled={chargement}>
              <SelectTrigger id="langue-sms" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {t.reglages.langOptions.map((l) => (
                  <SelectItem key={l.value} value={l.value}>
                    {l.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[0.72rem] text-muted-foreground">
              {t.reglages.smsLangNote}
            </p>
          </div>

          <div className="grid gap-2">
            <label className="etiquette" htmlFor="format-sms">
              {t.reglages.formatLabel}
            </label>
            <Select value={format} onValueChange={setFormat} disabled={chargement}>
              <SelectTrigger id="format-sms" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {t.reglages.formatOptions.map((f) => (
                  <SelectItem key={f.value} value={f.value}>
                    {f.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[0.72rem] text-muted-foreground">
              {t.reglages.formatNote}
            </p>
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <span className="etiquette">{t.reglages.alertModeLabel}</span>
            <div className="flex items-center gap-3 pt-1">
              <Bascule id="canal-vocal" actif={vocal} onChange={setVocal} />
              <label htmlFor="canal-vocal" className="text-sm font-medium">
                {t.reglages.voiceToggleLabel}
              </label>
            </div>
            <p className="text-[0.72rem] text-muted-foreground">
              {t.reglages.voiceToggleNote}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-background/60 p-3.5 sm:col-span-2">
            <p className="font-mono text-[0.62rem] tracking-[0.1em] text-muted-foreground uppercase">
              {t.reglages.previewLabel}
            </p>
            <p className="mt-1.5 font-mono text-sm text-foreground">
              {previewTemplate(langue, format, vocal)}
            </p>
          </div>
        </div>

        <Button onClick={enregistrer} disabled={envoi || chargement}>
          {envoi && <CircleNotch className="animate-spin" />}
          {t.reglages.saveBtn}
        </Button>
      </CardContent>
    </Card>
  );
}

export default function Reglages() {
  const { t } = useApp();

  return (
    <div className="space-y-7">
      <Reveal>
        <h1 className="text-[clamp(1.6rem,3vw,2.2rem)]">{t.reglages.title}</h1>
        <p className="mt-3 max-w-[62ch] text-sm text-muted-foreground">
          {t.reglages.subtitle}
        </p>
      </Reveal>

      <Reveal delay={0.05}>
        <CanalMessage />
      </Reveal>

      <Reveal delay={0.1}>
        <Card className="rounded-xl">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center gap-2">
              <LockSimple size={15} className="text-muted-foreground" />
              <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
                {t.reglages.thresholdsHeading}
              </p>
            </div>
            <div className="divide-y divide-border">
              {t.reglages.thresholdsItems.map((s) => (
                <div
                  key={s.label}
                  className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-foreground">{s.label}</p>
                    <p className="text-xs text-muted-foreground">{s.note}</p>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums">
                    {s.valeur}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}
