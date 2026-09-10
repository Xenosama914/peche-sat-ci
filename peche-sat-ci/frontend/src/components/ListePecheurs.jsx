import { useEffect, useState } from "react";
import { ArrowsClockwise, CheckCircle, Circle, CircleNotch } from "@phosphor-icons/react";

import { listerPecheurs } from "@/api/client";
import { Button } from "@/components/ui/button";
import { dateCourte } from "@/lib/format";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function ListePecheurs({ onSelectionner, pecheurSelectionneId, rafraichir }) {
  const [pecheurs, setPecheurs] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  async function charger() {
    setChargement(true);
    setErreur(null);
    try {
      setPecheurs(await listerPecheurs());
    } catch {
      setErreur("Impossible de charger la liste des pêcheurs.");
    } finally {
      setChargement(false);
    }
  }

  useEffect(() => {
    charger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rafraichir]);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <span className="font-mono text-[0.7rem] tracking-[0.1em] text-muted-foreground uppercase">
          {chargement
            ? "Chargement"
            : `${pecheurs.length} pêcheur${pecheurs.length > 1 ? "s" : ""} · cliquez une ligne pour la choisir`}
        </span>
        <Button variant="ghost" size="sm" onClick={charger} disabled={chargement}>
          <ArrowsClockwise className={chargement ? "animate-spin" : ""} />
          Rafraîchir
        </Button>
      </div>

      {erreur && <p className="alerte alerte-erreur m-4">{erreur}</p>}

      {chargement && (
        <div className="space-y-2 p-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 animate-pulse rounded bg-secondary" />
          ))}
        </div>
      )}

      {!chargement && !erreur && pecheurs.length === 0 && (
        <p className="p-5 text-sm text-muted-foreground">
          Aucun pêcheur inscrit. Le formulaire ci-dessus est le point de départ.
        </p>
      )}

      {!chargement && !erreur && pecheurs.length > 0 && (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-9" />
                <TableHead>Nom</TableHead>
                <TableHead>Téléphone</TableHead>
                <TableHead>Pirogue</TableHead>
                <TableHead>Zone</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Inscrit le</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pecheurs.map((p) => {
                const selectionne = pecheurSelectionneId === p.id;
                return (
                  <TableRow
                    key={p.id}
                    onClick={() => onSelectionner?.(p)}
                    data-state={selectionne ? "selected" : undefined}
                    className="cursor-pointer"
                    style={
                      selectionne
                        ? {
                            background: "color-mix(in oklch, var(--primary) 10%, white)",
                            boxShadow: "inset 3px 0 0 var(--primary)",
                          }
                        : undefined
                    }
                  >
                    <TableCell className="pl-3">
                      {selectionne ? (
                        <CheckCircle size={18} weight="fill" className="text-primary" />
                      ) : (
                        <Circle size={18} className="text-muted-foreground/50" />
                      )}
                    </TableCell>
                    <TableCell className="font-medium text-foreground">{p.nom}</TableCell>
                    <TableCell className="font-mono text-[0.82rem]">{p.telephone}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {p.type_pirogue || "--"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {p.zone_rattachement || "--"}
                    </TableCell>
                    <TableCell>
                      <span
                        className="inline-flex items-center gap-1.5 font-mono text-[0.7rem] uppercase"
                        style={{
                          color:
                            p.statut === "actif"
                              ? "var(--statut-partez)"
                              : "var(--statut-neutre)",
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="size-1.5 rounded-full"
                          style={{ background: "currentColor" }}
                        />
                        {p.statut}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono text-[0.78rem] text-muted-foreground tabular-nums">
                      {dateCourte(p.date_inscription)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
