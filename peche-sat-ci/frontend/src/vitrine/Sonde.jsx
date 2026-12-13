import { useCallback, useEffect, useRef, useState } from "react";
import { ChatCircleText, Crosshair } from "@phosphor-icons/react";

import { useApp } from "@/context/AppContext";
import { mouvementReduit } from "@/lib/motion";
import { DecisionPuce } from "@/vitrine/elements";

// Le moment interactif du site : maintenir le bouton fait monter la sonde,
// les trois mesures se remplissent, puis le mot tombe.
const CIBLES = { chl: 0.71, sst: 26.1, vent: 4.2, score: 78 };
const DUREE_MONTEE = 1600; // ms
const DUREE_DESCENTE = 700;

function format(v, dec, lang) {
  return v.toLocaleString(lang === "fr" ? "fr-FR" : "en-US", {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  });
}

function Jauge({ libelle, valeur, part, unite }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-4 sm:grid-cols-[9rem_1fr_6.5rem]">
      <span className="text-[0.875rem] text-[oklch(0.8_0.02_220)]">{libelle}</span>
      <span className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <span
          className="block h-full origin-left rounded-full bg-[oklch(0.8_0.11_195)]"
          style={{ transform: `scaleX(${part})` }}
        />
      </span>
      <span className="text-right font-mono text-[0.875rem] text-white tabular-nums">
        {valeur} {unite}
      </span>
    </div>
  );
}

export default function Sonde({ v }) {
  const { lang } = useApp();
  const [p, setP] = useState(0);
  const [tient, setTient] = useState(false);
  const raf = useRef(null);
  const dernier = useRef(0);

  const boucle = useCallback(
    (maintenant) => {
      const dt = maintenant - (dernier.current || maintenant);
      dernier.current = maintenant;
      setP((prec) => {
        const suivant = tient
          ? Math.min(1, prec + dt / DUREE_MONTEE)
          : Math.max(0, prec - dt / DUREE_DESCENTE);
        if ((tient && suivant < 1) || (!tient && suivant > 0)) raf.current = requestAnimationFrame(boucle);
        else raf.current = null;
        return suivant;
      });
    },
    [tient],
  );

  useEffect(() => {
    if (mouvementReduit()) {
      setP(tient ? 1 : 0);
      return;
    }
    dernier.current = 0;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(raf.current);
  }, [tient, boucle]);

  const fini = p >= 1;
  const e = 1 - Math.pow(1 - p, 3); // ease-out cubique

  const commencer = (ev) => {
    ev.preventDefault();
    setTient(true);
  };
  const arreter = () => setTient(false);
  const clavier = (ev) => {
    if (ev.key === " " || ev.key === "Enter") {
      ev.preventDefault();
      if (ev.type === "keydown" && !ev.repeat) setTient(true);
      if (ev.type === "keyup") setTient(false);
    }
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
      <div>
        <h2 data-entre className="max-w-[14ch] text-inherit text-[clamp(2rem,4.2vw,3.4rem)] leading-[1.04] font-semibold tracking-[-0.035em]">
          {v.sonde.titre}
        </h2>
        <p data-entre className="mt-5 max-w-[42ch] text-[1.0625rem] leading-relaxed text-[oklch(0.8_0.02_220)]">
          {v.sonde.hint}
        </p>
      </div>

      <div
        data-entre
        className="rounded-3xl bg-[oklch(0.22_0.035_238)] p-6 shadow-[0_30px_80px_-30px_oklch(0.05_0.02_250/0.8)] ring-1 ring-white/10 sm:p-9"
      >
        <div className="space-y-4" aria-live="polite">
          <Jauge libelle={v.sonde.chl} valeur={format(CIBLES.chl * e, 2, lang)} part={e * 0.78} unite="mg/m³" />
          <Jauge libelle={v.sonde.sst} valeur={format(CIBLES.sst * e, 1, lang)} part={e * 0.62} unite="°C" />
          <Jauge libelle={v.sonde.vent} valeur={format(CIBLES.vent * e, 1, lang)} part={e * 0.28} unite="m/s" />
        </div>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-t border-white/10 pt-7">
          <div className="flex items-baseline gap-2">
            <span className="text-[4.5rem] leading-[0.85] font-semibold tracking-[-0.04em] text-white tabular-nums">
              {Math.round(CIBLES.score * e)}
            </span>
            <span className="font-mono text-[0.8rem] text-[oklch(0.75_0.02_220)]">{v.sonde.sur}</span>
          </div>

          <button
            type="button"
            onPointerDown={commencer}
            onPointerUp={arreter}
            onPointerLeave={arreter}
            onPointerCancel={arreter}
            onKeyDown={clavier}
            onKeyUp={clavier}
            onContextMenu={(ev) => ev.preventDefault()}
            className="relative inline-flex h-14 touch-none items-center gap-2.5 overflow-hidden rounded-full bg-white px-6 text-[0.95rem] font-semibold text-[oklch(0.2_0.04_235)] select-none transition-transform duration-150 active:scale-[0.97]"
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 origin-left bg-[oklch(0.85_0.11_190)]"
              style={{ transform: `scaleX(${p})` }}
            />
            <Crosshair size={20} weight="bold" className="relative" />
            <span className="relative">{v.sonde.bouton}</span>
          </button>
        </div>

        <div
          className="grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]"
          style={{ gridTemplateRows: fini ? "1fr" : "0fr", opacity: fini ? 1 : 0 }}
        >
          <div className="overflow-hidden">
            <div className="mt-7 flex flex-col gap-4 rounded-2xl bg-white/[0.06] p-5 sm:flex-row sm:items-start">
              <DecisionPuce d="PARTEZ" grand />
              <div className="min-w-0">
                <p className="text-white">{v.sonde.verdict}</p>
                <p className="mt-2 flex items-start gap-2 font-mono text-[0.82rem] text-[oklch(0.8_0.02_220)]">
                  <ChatCircleText size={16} className="mt-0.5 shrink-0" />
                  {v.sonde.sms}
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-5 text-[0.8rem] text-[oklch(0.72_0.02_220)]">{v.sonde.relache}</p>
      </div>
    </div>
  );
}
