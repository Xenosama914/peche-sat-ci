import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { ArrowDown } from "@phosphor-icons/react";

import { DecisionPuce } from "@/vitrine/elements";

gsap.registerPlugin(ScrollTrigger);

const BASE = import.meta.env.BASE_URL;
const VIDEO = `${BASE}visuels/descente.mp4`;
const POSTER = `${BASE}visuels/orbite.webp`;
const FIN = `${BASE}visuels/pirogue-aube.webp`;

// Le film de 6 s descend de l'orbite jusqu'à la mer ; le défilement le
// pilote image par image. Quatre phrases se relaient pendant la descente.
const BANDES = [
  { de: 0, a: 0.17 },
  { de: 0.22, a: 0.42 },
  { de: 0.47, a: 0.7 },
  { de: 0.76, a: 1 },
];
const ALTITUDES = ["705 km", "80 km", "2 km", "0 m"];

function useDescenteActive() {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    const maj = () => setActive(mq.matches);
    maj();
    mq.addEventListener("change", maj);
    return () => mq.removeEventListener("change", maj);
  }, []);
  return active;
}

function Actions({ v, onInscrire }) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <a href="#inscription" onClick={onInscrire} className="btn-site btn-site-plein">
        {v.nav.inscrire}
      </a>
      <a href="#marche" className="btn-site btn-site-verre">
        {v.hero.voir}
      </a>
    </div>
  );
}

function HeroStatique({ v }) {
  return (
    <section className="relative isolate flex min-h-[100svh] items-end overflow-hidden bg-[oklch(0.16_0.02_245)] text-white">
      <img src={FIN} alt="" className="absolute inset-0 -z-10 size-full object-cover object-[62%_center]" />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background:
            "linear-gradient(to top, oklch(0.14 0.03 240 / 0.92) 8%, oklch(0.14 0.03 240 / 0.35) 55%, oklch(0.14 0.03 240 / 0.15))",
        }}
      />
      <div className="mx-auto w-full max-w-[76rem] px-5 pt-32 pb-16 sm:px-8" data-entree>
        <p className="font-mono text-[0.8rem] text-white/70">{v.hero.coords}</p>
        <h1 className="mt-4 max-w-[14ch] text-[2.6rem] leading-[1.02] font-semibold tracking-[-0.035em] text-white sm:text-[3.6rem]">
          {v.hero.b4}
        </h1>
        <p className="mt-5 max-w-[46ch] text-[1.05rem] leading-relaxed text-white/85">
          {v.hero.statique}
        </p>
        <Actions v={v} />
      </div>
    </section>
  );
}

export default function HeroDescente({ v }) {
  const active = useDescenteActive();
  const section = useRef(null);
  const video = useRef(null);
  const bandes = useRef([]);
  const altitude = useRef(null);
  const couche = useRef(null);
  const jauge = useRef(null);
  const [pret, setPret] = useState(false);

  // Le film est chargé en blob : la lecture image par image n'est fluide
  // que si tout le fichier est déjà là.
  useEffect(() => {
    if (!active) return;
    let url = null;
    let annule = false;
    fetch(VIDEO)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("film"))))
      .then((b) => {
        if (annule) return;
        url = URL.createObjectURL(b);
        const el = video.current;
        el.src = url;
        el.addEventListener("loadeddata", () => setPret(true), { once: true });
        el.load();
      })
      .catch(() => {});
    return () => {
      annule = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [active]);

  useLayoutEffect(() => {
    if (!active || !section.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: section.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
          onUpdate: (self) => {
            const p = self.progress;
            const el = video.current;
            if (el && el.readyState >= 2 && el.duration) {
              const t = p * (el.duration - 0.05);
              if (Math.abs(el.currentTime - t) > 0.02) el.currentTime = t;
            }
            const i = Math.min(3, Math.floor(p * 4));
            if (altitude.current) altitude.current.textContent = ALTITUDES[i];
            if (couche.current) couche.current.textContent = v.hero.couches[i];
            if (jauge.current) jauge.current.style.transform = `scaleY(${p})`;
          },
        },
      });

      bandes.current.forEach((el, i) => {
        if (!el) return;
        const { de, a } = BANDES[i];
        const mots = el.querySelectorAll("[data-mot]");
        const duree = a - de;
        if (i > 0) {
          tl.fromTo(
            mots,
            { autoAlpha: 0, yPercent: 60, filter: "blur(8px)" },
            { autoAlpha: 1, yPercent: 0, filter: "blur(0px)", stagger: duree * 0.06, duration: duree * 0.35 },
            de,
          );
          tl.fromTo(el.querySelectorAll("[data-sous]"), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: duree * 0.3 }, de + duree * 0.25);
        }
        if (i < 3) {
          tl.to(el, { autoAlpha: 0, y: -40, filter: "blur(6px)", duration: duree * 0.3 }, a - duree * 0.3);
        }
      });
      tl.to("[data-indice]", { autoAlpha: 0, duration: 0.04 }, 0.02);
      tl.set({}, {}, 1);
    }, section);
    return () => ctx.revert();
  }, [active, v]);

  if (!active) return <HeroStatique v={v} />;

  const titres = [v.hero.b1, v.hero.b2, v.hero.b3, v.hero.b4];
  const sous = [v.hero.b1sub, v.hero.b2sub, v.hero.b3sub, v.hero.b4sub];

  return (
    <section ref={section} className="relative h-[520vh] bg-[oklch(0.12_0.02_250)]">
      <div className="sticky top-0 h-[100svh] overflow-hidden text-white">
        <img
          src={POSTER}
          alt=""
          className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${pret ? "opacity-0" : "opacity-100"}`}
        />
        <video
          ref={video}
          muted
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
          className="absolute inset-0 size-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to right, oklch(0.1 0.02 250 / 0.5), oklch(0.1 0.02 250 / 0.18) 45%, transparent 65%), radial-gradient(ellipse 90% 70% at 50% 45%, transparent 40%, oklch(0.1 0.02 250 / 0.55)), linear-gradient(to bottom, oklch(0.1 0.02 250 / 0.35), transparent 30%, transparent 60%, oklch(0.1 0.02 250 / 0.6))",
          }}
        />

        {/* instrument : altitude et couche traversée */}
        <div className="absolute top-1/2 right-6 hidden -translate-y-1/2 items-center gap-3 font-mono text-[0.75rem] text-white/75 lg:flex" aria-hidden="true">
          <div className="text-right">
            <p ref={couche} className="text-white">{v.hero.couches[0]}</p>
            <p ref={altitude} className="tabular-nums">705 km</p>
          </div>
          <div className="h-40 w-px overflow-hidden bg-white/20">
            <div ref={jauge} className="h-full w-full origin-top bg-white" style={{ transform: "scaleY(0)" }} />
          </div>
        </div>

        {titres.map((titre, i) => (
          <div
            key={i}
            ref={(el) => (bandes.current[i] = el)}
            className={`absolute inset-x-0 mx-auto w-full max-w-[76rem] px-8 ${
              i < 2 ? "top-[22%]" : "bottom-[12%]"
            }`}
          >
            {i === 0 && <p className="mb-5 font-mono text-[0.8rem] text-white/70">{v.hero.coords}</p>}
            {(() => {
              const Balise = i === 0 ? "h1" : "h2";
              return (
                <Balise className="max-w-[18ch] text-[clamp(2.6rem,5.6vw,5rem)] leading-[1] font-semibold tracking-[-0.04em] text-white [text-shadow:0_1px_2px_oklch(0.1_0.02_250/0.35),0_2px_36px_oklch(0.1_0.02_250/0.55)]">
                  {titre.split(" ").map((mot, j) => (
                    <span key={j}>
                      <span data-mot className="inline-block will-change-transform">
                        {mot}
                      </span>{" "}
                    </span>
                  ))}
                </Balise>
              );
            })()}
            <p data-sous className="mt-5 max-w-[44ch] text-[1.15rem] leading-relaxed text-white/90 [text-shadow:0_1px_12px_oklch(0.1_0.02_250/0.6)]">
              {i === 3 ? (
                <>
                  <DecisionPuce d="PARTEZ" />, <DecisionPuce d="ATTENDEZ" /> {v.hero.ou}{" "}
                  <DecisionPuce d="EVITEZ" />.{" "}
                  {sous[i]}
                </>
              ) : (
                sous[i]
              )}
            </p>
            {i === 3 && (
              <div data-sous>
                <Actions v={v} />
              </div>
            )}
          </div>
        ))}

        <p
          data-indice
          className="absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-1.5 font-mono text-[0.72rem] text-white/60"
          aria-hidden="true"
        >
          {v.hero.defiler} <ArrowDown size={13} className="animate-bounce motion-reduce:animate-none" />
        </p>
      </div>
    </section>
  );
}
