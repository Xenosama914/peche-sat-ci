import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CircleNotch, LockSimple, SignOut } from "@phosphor-icons/react";

import {
  connexionCooperative,
  obtenirJeton,
  obtenirTableauBordCooperative,
  stockerJeton,
  supprimerJeton,
} from "@/api/client";
import { dateHeure } from "@/lib/format";
import { decision as infoDecision } from "@/lib/statut";
import Reveal from "@/components/Reveal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import DecisionBadge from "@/components/DecisionBadge";

const AXE = "var(--muted-foreground)";
const GRILLE = "var(--border)";
const POLICE_AXE = { fill: AXE, fontSize: 11, fontFamily: "Geist Mono, monospace" };

const COULEUR_DECISION = {
  PARTEZ: "var(--chart-1)",
  ATTENDEZ: "var(--chart-2)",
  EVITEZ: "var(--chart-3)",
};

function couleurDecision(d) {
  return COULEUR_DECISION[d] || "var(--chart-5)";
}

// Compte de démonstration pré-rempli : il suffit de valider pour entrer.
const DEMO_EMAIL = "admin@coop-abidjan.ci";
const DEMO_MDP = "coop-abidjan";

function FormulaireConnexion({ onConnecte }) {
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [motDePasse, setMotDePasse] = useState(DEMO_MDP);
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setEnvoi(true);
    setErreur(null);
    try {
      const { jeton } = await connexionCooperative(email, motDePasse);
      stockerJeton(jeton);
      onConnecte();
    } catch (err) {
      setErreur(err.response?.data?.detail || "Connexion impossible.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Card className="mx-auto mt-4 max-w-md">
      <CardContent className="p-6">
        <div className="mb-1 flex items-center gap-2">
          <LockSimple size={15} className="text-primary" />
          <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
            Espace coopérative
          </p>
        </div>
        <h1 className="mt-2 mb-5 text-[1.4rem]">Votre flotte, vos alertes.</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="c-email">Email</Label>
            <Input
              id="c-email"
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="c-mdp">Mot de passe</Label>
            <Input
              id="c-mdp"
              required
              type="password"
              autoComplete="current-password"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
            />
          </div>
          {erreur && <p className="alerte alerte-erreur">{erreur}</p>}
          <Button type="submit" disabled={envoi} className="w-full">
            {envoi && <CircleNotch className="animate-spin" />}
            Se connecter
          </Button>
          <p className="text-center text-[0.72rem] text-muted-foreground">
            Compte de démonstration déjà saisi — cliquez pour entrer.
          </p>
        </form>
      </CardContent>
    </Card>
  );
}

function Tuile({ label, valeur, note }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="font-mono text-[0.62rem] tracking-[0.12em] text-muted-foreground uppercase">
        {label}
      </p>
      <p className="mt-2 text-[1.9rem] leading-none font-semibold tabular-nums tracking-[-0.02em]">
        {valeur}
      </p>
      {note && <p className="mt-2 text-[0.7rem] text-muted-foreground">{note}</p>}
    </div>
  );
}

// Les réponses des pêcheurs par SMS entrant (1 / 2 / 3), 30 derniers jours.
// C'est la seule vérité terrain du service.
function RetoursPecheurs({ retours }) {
  const r = retours || { beaucoup: 0, moyen: 0, rien: 0, total: 0 };
  const lignes = [
    { code: "1", libelle: "Beaucoup de poisson", valeur: r.beaucoup, jeton: "var(--statut-partez)" },
    { code: "2", libelle: "Prise moyenne", valeur: r.moyen, jeton: "var(--statut-attendez)" },
    { code: "3", libelle: "Rien", valeur: r.rien, jeton: "var(--statut-evitez)" },
  ];
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-baseline justify-between">
          <h3 className="text-[1.05rem]">Retours pêcheurs (SMS entrant)</h3>
          <span className="font-mono text-[0.72rem] text-muted-foreground tabular-nums">
            {r.total} réponse{r.total > 1 ? "s" : ""} · 30 j
          </span>
        </div>
        <p className="mt-1 mb-4 text-[0.78rem] text-muted-foreground">
          Le pêcheur répond au message du matin par 1, 2 ou 3.
        </p>
        <div className="grid grid-cols-3 gap-3">
          {lignes.map((l) => (
            <div key={l.code} className="rounded-md border border-border p-3">
              <div className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full"
                  style={{ background: l.jeton }}
                />
                <span className="font-mono text-[0.62rem] tracking-[0.1em] text-muted-foreground uppercase">
                  {l.code} · {l.libelle}
                </span>
              </div>
              <p className="mt-2 text-[1.7rem] leading-none font-semibold tabular-nums">
                {l.valeur}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function CadreInfoBulle({ children }) {
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-lg">
      {children}
    </div>
  );
}

function InfoBulleDecisions({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { decision, total } = payload[0].payload;
  return (
    <CadreInfoBulle>
      <p className="font-mono tracking-[0.06em]" style={{ color: couleurDecision(decision) }}>
        {infoDecision(decision).libelle}
      </p>
      <p className="mt-1 text-muted-foreground">{total} alerte(s)</p>
    </CadreInfoBulle>
  );
}

function InfoBulleJour({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <CadreInfoBulle>
      <p className="mb-1 font-mono tracking-[0.06em] text-foreground">{label}</p>
      {payload.map((entree) => (
        <p key={entree.dataKey} style={{ color: entree.color }}>
          {entree.value} {entree.name}
        </p>
      ))}
    </CadreInfoBulle>
  );
}

function TableauBord({ donnees, onDeconnexion }) {
  const noms = { partez: "Partez", attendez: "Attendez", evitez: "Évitez" };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
            Espace coopérative
          </p>
          <h1 className="mt-2 text-[clamp(1.6rem,3vw,2.2rem)]">{donnees.cooperative}</h1>
        </div>
        <Button variant="ghost" size="sm" onClick={onDeconnexion}>
          <SignOut /> Se déconnecter
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tuile label="Pêcheurs actifs" valeur={donnees.pecheurs_actifs} />
        <Tuile label="Alertes envoyées, 30 j" valeur={donnees.alertes_30j} />
        <Tuile
          label="SMS réellement délivrés, 30 j"
          valeur={donnees.sms_reellement_envoyes_30j}
          note="Le reste est en simulation, mode bac à sable"
        />
        <Tuile
          label="Taux Évitez"
          valeur={`${donnees.taux_evitez_pct}%`}
          note="Sorties dangereuses désamorcées"
        />
      </div>

      <RetoursPecheurs retours={donnees.retours_inbound_30j} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardContent className="p-5">
            <h3 className="mb-4 text-[1.05rem]">Répartition des décisions, 30 derniers jours</h3>
            {donnees.repartition_decisions.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune alerte sur la période.</p>
            ) : (
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={donnees.repartition_decisions} barCategoryGap="30%">
                  <CartesianGrid vertical={false} stroke={GRILLE} />
                  <XAxis
                    dataKey="decision"
                    tick={POLICE_AXE}
                    axisLine={{ stroke: GRILLE }}
                    tickLine={false}
                    tickFormatter={(d) => infoDecision(d).libelle}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={POLICE_AXE}
                    axisLine={false}
                    tickLine={false}
                    width={28}
                  />
                  <Tooltip content={<InfoBulleDecisions />} cursor={{ fill: "var(--secondary)" }} />
                  <Bar dataKey="total" radius={[4, 4, 0, 0]} maxBarSize={48}>
                    {donnees.repartition_decisions.map((entree) => (
                      <Cell key={entree.decision} fill={couleurDecision(entree.decision)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <h3 className="mb-4 text-[1.05rem]">Alertes par jour, 14 derniers jours</h3>
            {donnees.alertes_par_jour_14j.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune alerte sur la période.</p>
            ) : (
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={donnees.alertes_par_jour_14j} barCategoryGap="20%">
                  <CartesianGrid vertical={false} stroke={GRILLE} />
                  <XAxis
                    dataKey="jour"
                    tick={POLICE_AXE}
                    axisLine={{ stroke: GRILLE }}
                    tickLine={false}
                    tickFormatter={(j) => j.slice(5)}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={POLICE_AXE}
                    axisLine={false}
                    tickLine={false}
                    width={28}
                  />
                  <Tooltip content={<InfoBulleJour />} cursor={{ fill: "var(--secondary)" }} />
                  <Legend
                    formatter={(valeur) => (
                      <span style={{ color: AXE, fontSize: 11, fontFamily: "Geist Mono, monospace" }}>
                        {noms[String(valeur).toLowerCase()] || valeur}
                      </span>
                    )}
                  />
                  <Bar dataKey="partez" name="Partez" stackId="j" fill="var(--chart-1)" />
                  <Bar dataKey="attendez" name="Attendez" stackId="j" fill="var(--chart-2)" />
                  <Bar
                    dataKey="evitez"
                    name="Évitez"
                    stackId="j"
                    fill="var(--chart-3)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="border-b border-border px-4 py-2.5 font-mono text-[0.7rem] tracking-[0.1em] text-muted-foreground uppercase">
          Dernières alertes
        </div>
        {donnees.dernieres_alertes.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">
            Aucune alerte envoyée pour le moment.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pêcheur</TableHead>
                  <TableHead>Décision</TableHead>
                  <TableHead className="text-right">Score</TableHead>
                  <TableHead>SMS</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {donnees.dernieres_alertes.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium text-foreground">{a.pecheur_nom}</TableCell>
                    <TableCell>
                      <DecisionBadge valeur={a.decision} taille="sm" />
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">{a.score}</TableCell>
                    <TableCell className="font-mono text-[0.78rem] text-muted-foreground uppercase">
                      {a.statut_sms}
                    </TableCell>
                    <TableCell className="text-right font-mono text-[0.78rem] text-muted-foreground tabular-nums">
                      {dateHeure(a.date_envoi)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function EspaceCooperative() {
  const [connecte, setConnecte] = useState(Boolean(obtenirJeton()));
  const [donnees, setDonnees] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState(null);

  async function charger() {
    setChargement(true);
    setErreur(null);
    try {
      setDonnees(await obtenirTableauBordCooperative());
    } catch (err) {
      if (err.response?.status === 401) {
        supprimerJeton();
        setConnecte(false);
      } else {
        setErreur("Impossible de charger le tableau de bord.");
      }
    } finally {
      setChargement(false);
    }
  }

  useEffect(() => {
    if (connecte) charger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connecte]);

  function handleDeconnexion() {
    supprimerJeton();
    setConnecte(false);
    setDonnees(null);
  }

  if (!connecte) {
    return <FormulaireConnexion onConnecte={() => setConnecte(true)} />;
  }

  if (chargement && !donnees) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border bg-card p-5">
        <CircleNotch className="animate-spin text-primary" />
        <span className="font-mono text-[0.76rem] tracking-[0.06em] text-muted-foreground uppercase">
          Chargement du tableau de bord
        </span>
      </div>
    );
  }

  if (erreur) {
    return <p className="alerte alerte-erreur">{erreur}</p>;
  }

  return donnees ? (
    <Reveal>
      <TableauBord donnees={donnees} onDeconnexion={handleDeconnexion} />
    </Reveal>
  ) : null;
}
