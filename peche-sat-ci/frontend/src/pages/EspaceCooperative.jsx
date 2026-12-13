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
import { useApp } from "@/context/AppContext";
import { dateHeure } from "@/lib/format";
import { decisionLabel } from "@/lib/statut";
import Reveal from "@/components/Reveal";
import BandeauDemo from "@/components/BandeauDemo";
import EnTete from "@/components/EnTete";
import Indicateurs, { Indicateur } from "@/components/Indicateurs";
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

const DEMO_EMAIL = "admin@coop-abidjan.ci";
const DEMO_MDP = "coop-abidjan";

function FormulaireConnexion({ onConnecte }) {
  const { t } = useApp();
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
      setErreur(err.response?.data?.detail || t.coop.loginError);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--ombre-haute)] md:grid-cols-[1.1fr_1fr]">
      <figure className="relative min-h-[13rem] md:min-h-[32rem]">
        <img
          src={`${import.meta.env.BASE_URL}visuels/pirogue-aube.webp`}
          alt=""
          className="absolute inset-0 size-full object-cover object-[60%_center]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, oklch(0.16 0.02 245 / 0.82), oklch(0.16 0.02 245 / 0.1) 55%, transparent)",
          }}
        />
        <figcaption className="absolute inset-x-0 bottom-0 p-6 text-[1.05rem] leading-snug font-medium text-balance text-[oklch(0.96_0.012_85)] md:p-8 md:text-[1.25rem]">
          {t.coop.loginVisualCaption}
        </figcaption>
      </figure>

      <div className="flex flex-col justify-center p-6 sm:p-10">
        <div className="mb-6 flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
            <LockSimple size={17} weight="bold" />
          </span>
          <p className="text-[0.8125rem] text-muted-foreground">{t.coop.loginEyebrow}</p>
        </div>
        <h1 className="mb-6 text-[1.6rem]">{t.coop.loginTitle}</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="c-email">{t.coop.emailLabel}</Label>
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
            <Label htmlFor="c-mdp">{t.coop.passwordLabel}</Label>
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
            {t.coop.loginBtn}
          </Button>
          <p className="text-center text-[0.72rem] text-muted-foreground">
            {t.coop.loginHint}
          </p>
        </form>
      </div>
    </div>
  );
}


function RetoursPecheurs({ retours, t }) {
  const r = retours || { beaucoup: 0, moyen: 0, rien: 0, total: 0 };
  const lignes = [
    { code: "1", libelle: t.coop.inbound1, valeur: r.beaucoup, jeton: "var(--statut-partez)" },
    { code: "2", libelle: t.coop.inbound2, valeur: r.moyen, jeton: "var(--statut-attendez)" },
    { code: "3", libelle: t.coop.inbound3, valeur: r.rien, jeton: "var(--statut-evitez)" },
  ];
  return (
    <Card className="rounded-xl">
      <CardContent className="p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-[1.05rem]">{t.coop.inboundTitle}</h3>
          <span className="font-mono text-[0.72rem] text-muted-foreground tabular-nums">
            {t.coop.inboundCount.replace("{n}", r.total)}
          </span>
        </div>
        <p className="mt-1 mb-4 text-[0.78rem] text-muted-foreground">
          {t.coop.inboundSub}
        </p>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
          {lignes.map((l) => (
            <div
              key={l.code}
              className="h-full transition-[width] duration-500"
              style={{
                width: r.total ? `${(l.valeur / r.total) * 100}%` : "0%",
                background: l.jeton,
              }}
            />
          ))}
        </div>
        <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-3">
          {lignes.map((l) => (
            <div key={l.code} className="flex items-baseline justify-between gap-3 sm:block">
              <dt className="flex items-center gap-1.5 text-[0.8125rem] text-muted-foreground">
                <span aria-hidden="true" className="size-2 rounded-full" style={{ background: l.jeton }} />
                {l.libelle}
              </dt>
              <dd className="mt-1 text-[1.6rem] leading-none font-semibold tabular-nums">
                {l.valeur}
                {r.total > 0 && (
                  <span className="ml-1.5 text-[0.8125rem] font-normal text-muted-foreground">
                    {Math.round((l.valeur / r.total) * 100)} %
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

function CadreInfoBulle({ children }) {
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg">
      {children}
    </div>
  );
}

function InfoBulleDecisions({ active, payload, t }) {
  if (!active || !payload?.length) return null;
  const { decision, total } = payload[0].payload;
  return (
    <CadreInfoBulle>
      <p className="font-mono tracking-[0.06em]" style={{ color: couleurDecision(decision) }}>
        {decisionLabel(decision, t)}
      </p>
      <p className="mt-1 text-muted-foreground">
        {total} {t.coop.chartUnit}
      </p>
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
  const { lang, t } = useApp();
  const noms = {
    partez: t.decisions.PARTEZ,
    attendez: t.decisions.ATTENDEZ,
    evitez: t.decisions.EVITEZ,
  };

  return (
    <div className="space-y-6">
      <EnTete
        titre={donnees.cooperative}
        actions={
          <Button variant="outline" size="sm" onClick={onDeconnexion}>
            <SignOut /> {t.coop.logout}
          </Button>
        }
      />

      <BandeauDemo />

      <Indicateurs>
        <Indicateur label={t.coop.kpiActive} valeur={donnees.pecheurs_actifs} />
        <Indicateur label={t.coop.kpiAlerts30} valeur={donnees.alertes_30j} />
        <Indicateur
          label={t.coop.kpiSmsDelivered}
          valeur={donnees.sms_reellement_envoyes_30j}
          note={t.coop.kpiSmsNote}
        />
        <Indicateur
          label={t.coop.kpiAvoidRate}
          valeur={`${donnees.taux_evitez_pct}%`}
          note={t.coop.kpiAvoidNote}
        />
      </Indicateurs>

      <RetoursPecheurs retours={donnees.retours_inbound_30j} t={t} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="rounded-xl">
          <CardContent className="p-5">
            <h3 className="mb-4 text-[1.05rem]">{t.coop.chartDecisionsTitle}</h3>
            {donnees.repartition_decisions.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t.coop.chartEmpty}</p>
            ) : (
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={donnees.repartition_decisions} barCategoryGap="30%">
                  <CartesianGrid vertical={false} stroke={GRILLE} />
                  <XAxis
                    dataKey="decision"
                    tick={POLICE_AXE}
                    axisLine={{ stroke: GRILLE }}
                    tickLine={false}
                    tickFormatter={(d) => decisionLabel(d, t)}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={POLICE_AXE}
                    axisLine={false}
                    tickLine={false}
                    width={32}
                  />
                  <Tooltip
                    content={<InfoBulleDecisions t={t} />}
                    cursor={{ fill: "var(--secondary)" }}
                  />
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

        <Card className="rounded-xl">
          <CardContent className="p-5">
            <h3 className="mb-4 text-[1.05rem]">{t.coop.chartDailyTitle}</h3>
            {donnees.alertes_par_jour_14j.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t.coop.chartEmpty}</p>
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
                    width={32}
                  />
                  <Tooltip content={<InfoBulleJour />} cursor={{ fill: "var(--secondary)" }} />
                  <Legend
                    formatter={(valeur) => (
                      <span
                        style={{
                          color: AXE,
                          fontSize: 11,
                          fontFamily: "Geist Mono, monospace",
                        }}
                      >
                        {noms[String(valeur).toLowerCase()] || valeur}
                      </span>
                    )}
                  />
                  <Bar dataKey="partez" name={t.decisions.PARTEZ} stackId="j" fill="var(--chart-1)" />
                  <Bar dataKey="attendez" name={t.decisions.ATTENDEZ} stackId="j" fill="var(--chart-2)" />
                  <Bar
                    dataKey="evitez"
                    name={t.decisions.EVITEZ}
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

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3 text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
          {t.coop.recentTitle}
        </div>
        {donnees.dernieres_alertes.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">{t.coop.recentEmpty}</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.coop.colFisherman}</TableHead>
                  <TableHead>{t.coop.colDecision}</TableHead>
                  <TableHead className="text-right">{t.coop.colScore}</TableHead>
                  <TableHead>{t.coop.colSms}</TableHead>
                  <TableHead className="text-right">{t.coop.colSentAt}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {donnees.dernieres_alertes.map((a, i) => (
                  <TableRow key={a.id} style={{ "--i": i }}>
                    <TableCell className="font-medium text-foreground">{a.pecheur_nom}</TableCell>
                    <TableCell>
                      <DecisionBadge valeur={a.decision} taille="sm" />
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">{a.score}</TableCell>
                    <TableCell className="text-muted-foreground text-[0.75rem]">
                      {a.statut_sms}
                    </TableCell>
                    <TableCell className="text-right font-mono text-[0.78rem] text-muted-foreground tabular-nums">
                      {dateHeure(a.date_envoi, lang)}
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
  const { t } = useApp();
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
        setErreur(t.coop.loadError);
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
      <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-5">
        <CircleNotch className="animate-spin text-primary" />
        <span className="text-muted-foreground text-[0.75rem]">
          {t.coop.loadingDashboard}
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
