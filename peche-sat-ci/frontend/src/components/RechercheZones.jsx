import { ArrowsClockwise, CircleNotch, MagnifyingGlass } from "@phosphor-icons/react";

import { useApp } from "@/context/AppContext";
import { decisionLabel } from "@/lib/statut";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function fraicheur(iso, t) {
  if (!iso) return t.searchZones.freshNever;
  const h = (Date.now() - new Date(iso).getTime()) / 3_600_000;
  if (h < 1) return t.searchZones.freshLessHour;
  if (h < 24) return t.searchZones.freshHours.replace("{n}", Math.round(h));
  return t.searchZones.freshDays.replace("{n}", Math.round(h / 24));
}

export default function RechercheZones({
  zones,
  calculeLe,
  portFocus,
  onPortFocus,
  propices,
  onPropices,
  onRafraichir,
  rafraichissement,
}) {
  const { t } = useApp();

  const parRegion = [];
  for (const z of zones) {
    let g = parRegion.find((x) => x.region === z.region);
    if (!g) {
      g = { region: z.region, ports: [] };
      parRegion.push(g);
    }
    g.ports.push(z);
  }
  const nbPropices = zones.filter((z) => z.decision === "PARTEZ").length;

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-[var(--ombre-panneau)] sm:p-5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[220px] flex-1">
          <label className="etiquette flex items-center gap-1.5" htmlFor="recherche-port">
            <MagnifyingGlass size={12} />
            {t.searchZones.label}
          </label>
          <Select value={portFocus || ""} onValueChange={onPortFocus}>
            <SelectTrigger id="recherche-port" className="w-full">
              <SelectValue placeholder={t.searchZones.placeholder} />
            </SelectTrigger>
            <SelectContent>
              {parRegion.map((g) => (
                <SelectGroup key={g.region}>
                  <SelectLabel>{g.region}</SelectLabel>
                  {g.ports.map((z) => (
                    <SelectItem key={z.cle} value={z.cle}>
                      {z.libelle}
                      {z.decision ? ` - ${decisionLabel(z.decision, t)}` : ""}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          type="button"
          variant={propices ? "default" : "outline"}
          onClick={() => onPropices(!propices)}
        >
          {t.searchZones.favorableOnly} ({nbPropices})
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={onRafraichir}
          disabled={rafraichissement}
        >
          {rafraichissement ? (
            <CircleNotch className="animate-spin" />
          ) : (
            <ArrowsClockwise />
          )}
          {rafraichissement ? t.searchZones.refreshBusy : t.searchZones.refreshIdle}
        </Button>
      </div>

      <p className="mt-2.5 text-[0.75rem] text-muted-foreground">
        {fraicheur(calculeLe, t)}
        {rafraichissement && ` (${t.searchZones.refreshingHint})`}
      </p>
    </div>
  );
}
