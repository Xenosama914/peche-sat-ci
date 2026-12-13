import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  CaretDown,
  ChatText,
  Check,
  CircleNotch,
  CloudSlash,
  Gauge,
  List,
  Broadcast,
  X,
} from "@phosphor-icons/react";

import { useApp } from "@/context/AppContext";
import { VITRINE } from "@/i18n/vitrine";
import { envoyerDemandeInscription } from "@/api/client";
import { mouvementReduit } from "@/lib/motion";
import Marque from "@/components/Marque";
import HeroDescente from "@/vitrine/HeroDescente";
import Sonde from "@/vitrine/Sonde";
import { DecisionPuceClaire, Lede, Section, Titre } from "@/vitrine/elements";

gsap.registerPlugin(ScrollTrigger);

const BASE = import.meta.env.BASE_URL;

/* ---------------------------------------------------------------- nav */
function NavSite({ v, onEspace }) {
  const { lang, toggleLang, t } = useApp();
  const [solide, setSolide] = useState(false);
  const [ouvert, setOuvert] = useState(false);

  useEffect(() => {
    const maj = () => {
      const hero = document.getElementById("haut");
      const seuil = hero ? hero.offsetHeight - 80 : 200;
      setSolide(window.scrollY > seuil);
    };
    maj();
    window.addEventListener("scroll", maj, { passive: true });
    window.addEventListener("resize", maj);
    return () => {
      window.removeEventListener("scroll", maj);
      window.removeEventListener("resize", maj);
    };
  }, []);

  const liens = [
    ["prix", v.nav.prix],
    ["marche", v.nav.marche],
    ["pour-les-cooperatives", v.nav.cooperative],
    ["questions", v.nav.questions],
  ];
  const clair = solide || ouvert;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow,color] duration-300 ${
        clair
          ? "bg-background/88 text-foreground shadow-[0_1px_0_var(--border)] backdrop-blur-xl"
          : "bg-transparent text-white"
      }`}
    >
      <div className="mx-auto flex h-16 w-full max-w-[76rem] items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#haut" className="flex items-center gap-2.5" onClick={() => setOuvert(false)}>
          <Marque taille={30} inverse={!clair} />
          <span className="text-[0.98rem] font-semibold tracking-[-0.01em]">Pêche-Sat CI</span>
        </a>

        <nav className="hidden items-center gap-1 lg:flex" aria-label={v.nav.site}>
          {liens.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className={`lien-nav rounded-full px-3.5 py-2 text-[0.9rem] font-medium transition-colors ${
                clair ? "text-foreground/75 hover:text-foreground" : "text-white/80 hover:text-white"
              }`}
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLang}
            aria-label={t.nav.switchLangAria}
            className={`hidden h-9 min-w-9 rounded-full px-2 font-mono text-[0.75rem] font-medium uppercase transition-colors sm:inline-flex sm:items-center sm:justify-center ${
              clair ? "text-foreground/70 hover:bg-secondary" : "text-white/80 hover:bg-white/10"
            }`}
          >
            {lang === "fr" ? "EN" : "FR"}
          </button>
          <button
            type="button"
            onClick={onEspace}
            className={`hidden h-10 items-center rounded-full px-4 text-[0.9rem] font-medium transition-colors md:inline-flex ${
              clair
                ? "text-foreground ring-1 ring-border hover:bg-secondary"
                : "text-white ring-1 ring-white/35 hover:bg-white/10"
            }`}
          >
            {v.nav.espace}
          </button>
          <a href="#inscription" className="btn-site btn-site-plein hidden h-10 text-[0.9rem] sm:inline-flex">
            {v.nav.inscrire}
          </a>
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-full lg:hidden"
            aria-expanded={ouvert}
            aria-label={t.nav.mobileMenu}
            onClick={() => setOuvert((o) => !o)}
          >
            {ouvert ? <X size={20} /> : <List size={20} />}
          </button>
        </div>
      </div>

      {ouvert && (
        <div className="border-t border-border bg-background px-5 pt-3 pb-6 lg:hidden">
          <nav className="grid gap-1" aria-label={v.nav.site}>
            {liens.map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={() => setOuvert(false)}
                className="rounded-xl px-3 py-3 text-[1.05rem] font-medium hover:bg-secondary"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="mt-4 grid gap-2">
            <button type="button" onClick={onEspace} className="btn-site btn-site-contour justify-center">
              {v.nav.espace}
            </button>
            <a href="#inscription" onClick={() => setOuvert(false)} className="btn-site btn-site-plein justify-center">
              {v.nav.inscrire}
            </a>
            <button type="button" onClick={toggleLang} className="mt-1 font-mono text-[0.8rem] text-muted-foreground">
              {lang === "fr" ? "English" : "Français"}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

/* --------------------------------------------------------- sections */
function Prix({ v }) {
  return (
    <Section id="prix">
      <div className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20">
        <div>
          <Titre>{v.prix.titre}</Titre>
          <Lede className="mt-7">{v.prix.p1}</Lede>
          <Lede className="mt-4">{v.prix.p2}</Lede>
          <p className="mt-6 text-[0.8rem] text-muted-foreground">{v.prix.sources}</p>
        </div>
        <dl className="divide-y divide-border self-end border-y border-border">
          {v.prix.stats.map((s, i) => (
            <div key={i} data-entre className="flex items-baseline gap-6 py-6">
              <dt className="sr-only">{s.libelle}</dt>
              <dd className="w-[5.5ch] shrink-0 text-[3.2rem] leading-none font-semibold tracking-[-0.04em] text-primary tabular-nums">
                {s.compte != null ? (
                  <span data-compte={s.compte} data-suffixe={s.suffixe || ""}>
                    {s.compte}
                    {s.suffixe || ""}
                  </span>
                ) : (
                  s.valeur
                )}
              </dd>
              <dd className="text-[1rem] leading-snug text-muted-foreground">{s.libelle}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}

const ICONES_ETAPES = [Broadcast, Gauge, ChatText];

function Marche({ v }) {
  const ligne = useRef(null);
  const zone = useRef(null);

  useLayoutEffect(() => {
    if (mouvementReduit() || !ligne.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ligne.current,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: "none",
          scrollTrigger: { trigger: zone.current, start: "top 75%", end: "bottom 60%", scrub: 0.5 },
        },
      );
    }, zone);
    return () => ctx.revert();
  }, []);

  return (
    <Section id="marche" ton="teinte">
      <Titre>{v.marche.titre}</Titre>
      <div ref={zone} className="relative mt-16">
        <div aria-hidden="true" className="absolute top-8 right-[16%] left-[16%] hidden h-px bg-border md:block">
          <div ref={ligne} className="h-full origin-left bg-primary" />
        </div>
        <ol className="relative grid gap-12 md:grid-cols-3 md:gap-8">
          {v.marche.etapes.map((e, i) => {
            const Icone = ICONES_ETAPES[i];
            return (
              <li key={i} data-entre className="flex flex-col md:items-center md:text-center">
                <span className="flex size-16 items-center justify-center rounded-2xl bg-card text-primary shadow-[var(--ombre-panneau)] ring-1 ring-border">
                  <Icone size={30} weight="duotone" />
                </span>
                <p className="mt-6 font-mono text-[0.8rem] text-muted-foreground">
                  {v.marche.etape} {i + 1}
                </p>
                <h3 className="mt-1.5 text-[1.4rem] font-semibold tracking-[-0.02em]">{e.titre}</h3>
                <p className="mt-3 max-w-[34ch] text-[1rem] leading-relaxed text-muted-foreground">{e.texte}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </Section>
  );
}

function Nuage({ v }) {
  return (
    <Section id="nuage" ton="blanc">
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-20">
        <div>
          <span data-entre className="inline-flex size-14 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
            <CloudSlash size={28} weight="duotone" />
          </span>
          <Titre className="mt-7">{v.nuage.titre}</Titre>
        </div>
        <div className="self-end">
          <p data-entre>
            <DecisionPuceClaire d="DONNEES INDISPONIBLES" />
          </p>
          <Lede className="mt-6">{v.nuage.p1}</Lede>
          <Lede className="mt-4">{v.nuage.p2}</Lede>
        </div>
      </div>
    </Section>
  );
}

function PourCooperatives({ v, onEspace }) {
  return (
    <Section id="pour-les-cooperatives" ton="clair">
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <Titre>{v.coop.titre}</Titre>
          <ul className="mt-8 space-y-4">
            {v.coop.points.map((pt, i) => (
              <li key={i} data-entre className="flex gap-3.5 text-[1.0625rem] leading-relaxed">
                <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                  <Check size={14} weight="bold" />
                </span>
                <span className="text-foreground/85">{pt}</span>
              </li>
            ))}
          </ul>
          <button type="button" onClick={onEspace} data-entre className="btn-site btn-site-plein mt-9">
            {v.coop.ouvrir}
            <ArrowRight size={18} className="fleche" />
          </button>
        </div>
        <figure data-entre className="photo-cadre relative aspect-[4/3] overflow-hidden rounded-3xl shadow-[var(--ombre-haute)]">
          <img
            src={`${BASE}visuels/pirogue-aube.webp`}
            alt={v.coop.alt}
            loading="lazy"
            className="size-full object-cover object-[60%_center]"
          />
        </figure>
      </div>
    </Section>
  );
}

function Offre({ v }) {
  return (
    <Section id="offre" ton="nuit">
      <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-20">
        <div>
          <Titre>{v.offre.titre}</Titre>
          <Lede className="mt-7">{v.offre.lede}</Lede>
        </div>
        <div data-entre className="rounded-3xl bg-white p-8 text-[oklch(0.25_0.04_228)] shadow-[0_30px_80px_-30px_oklch(0.05_0.02_250/0.8)] sm:p-10">
          <p className="text-[0.9rem] font-medium text-[oklch(0.48_0.028_225)]">{v.offre.carte}</p>
          <p className="mt-2 text-[2rem] leading-tight font-semibold tracking-[-0.03em]">{v.offre.prix}</p>
          <ul className="mt-7 space-y-3.5 border-t border-[oklch(0.912_0.012_210)] pt-7">
            {v.offre.inclus.map((x) => (
              <li key={x} className="flex gap-3 text-[1rem]">
                <Check size={20} weight="bold" className="mt-0.5 shrink-0 text-[oklch(0.56_0.12_215)]" />
                {x}
              </li>
            ))}
          </ul>
          <a href="#inscription" className="btn-site btn-site-plein mt-8 w-full justify-center">
            {v.nav.inscrire}
          </a>
          <p className="mt-4 text-center text-[0.8rem] text-[oklch(0.48_0.028_225)]">{v.offre.note}</p>
        </div>
      </div>
    </Section>
  );
}

function Questions({ v }) {
  return (
    <Section id="questions" ton="blanc">
      <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <Titre className="lg:sticky lg:top-28 lg:self-start">{v.faq.titre}</Titre>
        <div className="divide-y divide-border border-y border-border">
          {v.faq.items.map(([q, r]) => (
            <details key={q} className="faq group" data-entre>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-[1.125rem] font-medium">
                {q}
                <CaretDown size={18} className="shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-180" />
              </summary>
              <p className="max-w-[62ch] pb-6 text-[1rem] leading-relaxed text-muted-foreground">{r}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}

const FORMSPREE = "https://formspree.io/f/mvkpwzaz";

function Inscription({ v }) {
  const [etat, setEtat] = useState({ envoi: false, note: null, fait: false });
  const [manquants, setManquants] = useState([]);

  async function soumettre(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const requis = ["cooperative", "nom", "contact", "zone"];
    const vides = requis.filter((k) => !String(d.get(k) || "").trim());
    setManquants(vides);
    if (vides.length) {
      setEtat((s) => ({ ...s, note: v.form.manque }));
      return;
    }
    setEtat({ envoi: true, note: null, fait: false });
    // Deux destinations : le moteur (la demande se range dans l'app) et
    // l'email, qui ne dort jamais et décide du message de succès.
    envoyerDemandeInscription({
      cooperative: d.get("cooperative"),
      nom_contact: d.get("nom"),
      contact: d.get("contact"),
      zone: d.get("zone") || null,
      nombre_pecheurs: d.get("pecheurs") || null,
    }).catch(() => {});
    try {
      const r = await fetch(FORMSPREE, { method: "POST", body: d, headers: { Accept: "application/json" } });
      if (!r.ok) throw new Error("refus");
      setEtat({ envoi: false, note: null, fait: true });
    } catch {
      setEtat({ envoi: false, note: v.form.echec, fait: false });
    }
  }

  const champ = (nom, libelle, props = {}) => (
    <div className="grid gap-2">
      <label htmlFor={`f-${nom}`} className="text-[0.875rem] font-medium">
        {libelle}
      </label>
      <input
        id={`f-${nom}`}
        name={nom}
        aria-invalid={manquants.includes(nom) || undefined}
        className="h-12 rounded-xl border border-input bg-card px-4 text-[1rem] transition-[border-color,box-shadow] duration-150 outline-none focus:border-ring focus:ring-4 focus:ring-ring/15 aria-invalid:border-destructive"
        {...props}
      />
    </div>
  );

  return (
    <Section id="inscription" ton="teinte">
      <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div>
          <Titre>{v.form.titre}</Titre>
          <Lede className="mt-7">{v.form.lede}</Lede>
        </div>
        <div data-entre className="rounded-3xl bg-card p-6 shadow-[var(--ombre-haute)] ring-1 ring-border sm:p-9">
          {etat.fait ? (
            <div role="status" className="py-10 text-center">
              <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--statut-partez)_14%,var(--card))] text-[var(--statut-partez)]">
                <Check size={28} weight="bold" />
              </span>
              <p className="mt-5 text-[1.25rem] font-semibold">{v.form.merci}</p>
              <p className="mt-2 text-muted-foreground">{v.form.merciNote}</p>
            </div>
          ) : (
            <form onSubmit={soumettre} noValidate className="grid gap-5">
              <input type="hidden" name="_subject" value="Pêche-Sat CI : demande d'inscription coopérative" />
              <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />
              {champ("cooperative", v.form.cooperative, { autoComplete: "organization", required: true })}
              <div className="grid gap-5 sm:grid-cols-2">
                {champ("nom", v.form.nom, { autoComplete: "name", required: true })}
                {champ("contact", v.form.contact, { autoComplete: "tel", required: true })}
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                {champ("zone", v.form.zone, { required: true })}
                {champ("pecheurs", v.form.pecheurs, { inputMode: "numeric" })}
              </div>
              <button type="submit" disabled={etat.envoi} className="btn-site btn-site-plein mt-2 h-12 justify-center">
                {etat.envoi && <CircleNotch size={18} className="animate-spin" />}
                {etat.envoi ? v.form.envoi : v.form.envoyer}
              </button>
              <p className={`text-[0.85rem] ${etat.note ? "text-destructive" : "text-muted-foreground"}`} aria-live="polite">
                {etat.note || v.form.note}
              </p>
            </form>
          )}
        </div>
      </div>
    </Section>
  );
}

function Pied({ v, onEspace }) {
  return (
    <footer className="bg-[oklch(0.15_0.025_242)] text-[oklch(0.86_0.015_220)]">
      <div className="mx-auto grid w-full max-w-[76rem] gap-10 px-5 py-16 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5 text-white">
            <Marque taille={30} inverse />
            <span className="font-semibold">Pêche-Sat CI</span>
          </div>
          <p className="mt-4 max-w-[34ch] text-[1rem] text-white/85">{v.pied.devise}</p>
          <p className="mt-4 text-[0.8rem] text-white/55">{v.pied.donnees}</p>
        </div>
        <div>
          <p className="text-[0.85rem] font-medium text-white">{v.pied.service}</p>
          <ul className="mt-4 space-y-2.5 text-[0.95rem]">
            <li><a className="lien-pied" href="#prix">{v.nav.prix}</a></li>
            <li><a className="lien-pied" href="#marche">{v.nav.marche}</a></li>
            <li><button type="button" className="lien-pied" onClick={onEspace}>{v.nav.espace}</button></li>
          </ul>
        </div>
        <div>
          <p className="text-[0.85rem] font-medium text-white">{v.pied.coops}</p>
          <ul className="mt-4 space-y-2.5 text-[0.95rem]">
            <li><a className="lien-pied" href="#questions">{v.nav.questions}</a></li>
            <li><a className="lien-pied" href="#inscription">{v.nav.inscrire}</a></li>
          </ul>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-[76rem] flex-wrap items-center justify-between gap-4 border-t border-white/10 px-5 py-6 text-[0.8rem] text-white/50 sm:px-8">
        <p className="max-w-[70ch]">{v.pied.ia}</p>
        <p>© 2026 Pêche-Sat CI</p>
      </div>
    </footer>
  );
}

/* -------------------------------------------------------------- page */
export default function Vitrine({ ancre, onEspace }) {
  const { lang } = useApp();
  const v = VITRINE[lang] || VITRINE.fr;

  // Arriver sur #inscription ou #questions depuis un lien : on y va.
  useEffect(() => {
    if (!ancre) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    const el = document.getElementById(ancre);
    if (el) requestAnimationFrame(() => el.scrollIntoView({ behavior: "instant", block: "start" }));
  }, [ancre]);

  useEffect(() => {
    const id = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => clearTimeout(id);
  }, [lang]);

  return (
    <div className="site-public">
      <a href="#prix" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">
        {v.nav.prix}
      </a>
      <NavSite v={v} onEspace={onEspace} />
      <main>
        <div id="haut">
          <HeroDescente v={v} />
        </div>
        <Prix v={v} />
        <Marche v={v} />
        <Section id="sonde" ton="nuit">
          <Sonde v={v} />
        </Section>
        <Nuage v={v} />
        <PourCooperatives v={v} onEspace={onEspace} />
        <Offre v={v} />
        <Questions v={v} />
        <Inscription v={v} />
      </main>
      <Pied v={v} onEspace={onEspace} />
    </div>
  );
}
