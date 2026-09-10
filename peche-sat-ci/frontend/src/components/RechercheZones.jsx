import { ArrowsClockwise, CircleNotch, MagnifyingGlass } from "@phosphor-icons/react";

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

function fraicheur(iso) {
  if (!iso) return "Zones pas encore lues";
  const h = (Date.now() - new Date(iso).getTime()) / 3_600_000;
  if (h < 1) return "Zones lues il y a moins d'une heure";
  if (h < 24) return `Zones lues il y a ${Math.round(h)} h`;
  return `Zones lues il y a ${Math.round(h / 24)} j`;
}

// Recherche d'un port + filtre « propices seulement » + rafraîchissement.
// Les ports sont groupés par région, d'ouest en est.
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
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[220px] flex-1">
          <label className="etiquette flex items-center gap-1.5" htmlFor="recherche-port">
            <MagnifyingGlass size={12} />
            Chercher un port de pêche artisanale
          </label>
          <Select value={portFocus || ""} onValueChange={onPortFocus}>
            <SelectTrigger id="recherche-port" className="w-full">
              <SelectValue placeholder="Choisir un port…" />
            </SelectTrigger>
            <SelectContent>
              {parRegion.map((g) => (
                <SelectGroup key={g.region}>
                  <SelectLabel>{g.region}</SelectLabel>
                  {g.ports.map((z) => (
                    <SelectItem key={z.cle} value={z.cle}>
                      {z.libelle}
                      {z.decision ? ` — ${z.decision}` : ""}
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
          title="N'afficher que les zones où la pêche est propice (vert)"
        >
          Zones propices ({nbPropices})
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
          {rafraichissement ? "Lecture des zones…" : "Lire les zones"}
        </Button>
      </div>

      <p className="mt-2 font-mono text-[0.68rem] text-muted-foreground">
        {fraicheur(calculeLe)}
        {rafraichissement && " · lecture satellite en cours, environ 1 minute"}
      </p>
    </div>
  );
}
