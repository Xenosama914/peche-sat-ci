import { useEffect, useMemo, useState } from "react";
import {
  ArrowsClockwise,
  CheckCircle,
  Circle,
  MagnifyingGlass,
} from "@phosphor-icons/react";

import { listerPecheurs } from "@/api/client";
import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { dateCourte } from "@/lib/format";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function ListePecheurs({
  onSelectionner,
  pecheurSelectionneId,
  rafraichir,
}) {
  const { lang, t } = useApp();
  const [pecheurs, setPecheurs] = useState([]);
  const [query, setQuery] = useState("");
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  async function charger() {
    setChargement(true);
    setErreur(null);
    try {
      setPecheurs(await listerPecheurs());
    } catch {
      setErreur(t.flotte.loadError);
    } finally {
      setChargement(false);
    }
  }

  useEffect(() => {
    charger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rafraichir]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return pecheurs;
    return pecheurs.filter(
      (p) =>
        p.nom?.toLowerCase().includes(q) ||
        p.telephone?.toLowerCase().includes(q) ||
        p.zone_rattachement?.toLowerCase().includes(q)
    );
  }, [pecheurs, query]);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <span className="font-mono text-[0.7rem] tracking-[0.08em] text-muted-foreground uppercase">
          {chargement
            ? t.flotte.loading
            : t.flotte.listCount.replace("{n}", filtered.length)}
        </span>

        <div className="flex items-center gap-2">
          <div className="relative">
            <MagnifyingGlass
              size={14}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.flotte.listSearchPlaceholder}
              aria-label={t.flotte.listSearchLabel}
              className="h-8 w-44 pl-8 text-xs sm:w-56"
            />
          </div>
          <Button variant="ghost" size="sm" onClick={charger} disabled={chargement}>
            <ArrowsClockwise className={chargement ? "animate-spin" : ""} />
            {t.flotte.refresh}
          </Button>
        </div>
      </div>

      {erreur && <p className="alerte alerte-erreur m-4">{erreur}</p>}

      {chargement && (
        <div className="space-y-2 p-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 animate-pulse rounded bg-secondary" />
          ))}
        </div>
      )}

      {!chargement && !erreur && filtered.length === 0 && (
        <p className="p-5 text-sm text-muted-foreground">{t.flotte.emptyList}</p>
      )}

      {!chargement && !erreur && filtered.length > 0 && (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-9" />
                <TableHead>{t.flotte.colName}</TableHead>
                <TableHead>{t.flotte.colPhone}</TableHead>
                <TableHead>{t.flotte.colBoat}</TableHead>
                <TableHead>{t.flotte.colZone}</TableHead>
                <TableHead>{t.flotte.colStatus}</TableHead>
                <TableHead className="text-right">{t.flotte.colDate}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => {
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
                            background: "color-mix(in oklch, var(--primary) 14%, var(--card))",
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
                      {dateCourte(p.date_inscription, lang)}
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
