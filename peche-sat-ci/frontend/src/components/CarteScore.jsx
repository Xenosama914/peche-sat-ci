import { useEffect, useRef, useState } from "react";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { CircleNotch } from "@phosphor-icons/react";

import { obtenirScore } from "@/api/client";
import { useApp } from "@/context/AppContext";
import { COULEUR_CARTE, decisionLabel } from "@/lib/statut";
import BoutonEcoute from "@/components/BoutonEcoute";
import FondCotier from "@/components/FondCotier";

const CENTRE = [4.55, -5.1];

function GestionClic({ onClic }) {
  useMapEvents({
    click(e) {
      onClic(e.latlng);
    },
  });
  return null;
}

function AllerAuPort({ port, refsMarqueurs }) {
  const map = useMap();
  useEffect(() => {
    if (!port) return;
    map.flyTo([port.latitude, port.longitude], 10, { duration: 0.8 });
    const m = refsMarqueurs.current[port.cle];
    if (m) setTimeout(() => m.openPopup(), 850);
  }, [port, map, refsMarqueurs]);
  return null;
}

function couleurDe(nom) {
  return COULEUR_CARTE[nom] || COULEUR_CARTE.gris;
}

export default function CarteScore({
  onScore,
  hauteur = 470,
  zones = [],
  portFocus = null,
  propicesUniquement = false,
}) {
  const { theme, t } = useApp();
  const [point, setPoint] = useState(null);
  const [score, setScore] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState(null);
  const refsMarqueurs = useRef({});

  async function handleClic(latlng) {
    setPoint(latlng);
    setChargement(true);
    setErreur(null);
    try {
      const resultat = await obtenirScore(latlng.lat, latlng.lng, t.map.clickedPoint);
      setScore(resultat);
      onScore?.(resultat);
    } catch (err) {
      setErreur(err.response?.data?.detail || t.map.serviceError);
      setScore(null);
    } finally {
      setChargement(false);
    }
  }

  const couleurPoint = score ? couleurDe(score.couleur) : COULEUR_CARTE.gris;
  const portChoisi = zones.find((z) => z.cle === portFocus) || null;
  const affichees = propicesUniquement
    ? zones.filter((z) => z.decision === "PARTEZ")
    : zones;
  const nbPropices = zones.filter((z) => z.decision === "PARTEZ").length;

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div style={{ height: hauteur }} className="w-full">
        <MapContainer center={CENTRE} zoom={7} className="h-full w-full">
          <FondCotier />
          {/* Fonds Esri « Canvas », servis sans clé d'API. CARTO (dark_all)
              exige désormais une clé et affichait « API key required ». */}
          {theme === "dark" ? (
            <>
              <TileLayer
                key="sombre-base"
                attribution='Tiles &copy; <a href="https://www.esri.com">Esri</a>'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
                maxZoom={16}
              />
              <TileLayer
                key="sombre-ref"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
                maxZoom={16}
              />
            </>
          ) : (
            <>
              <TileLayer
                attribution='Tiles &copy; <a href="https://www.esri.com">Esri</a>'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
                maxZoom={16}
              />
              <TileLayer
                url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
                maxZoom={16}
              />
            </>
          )}

          <GestionClic onClic={handleClic} />
          <AllerAuPort port={portChoisi} refsMarqueurs={refsMarqueurs} />

          {affichees.map((z) => {
            const c = couleurDe(z.couleur);
            const lu = Boolean(z.decision);
            return (
              <CircleMarker
                key={`${z.cle}-${z.decision || "aucune"}`}
                center={[z.latitude, z.longitude]}
                radius={z.decision === "PARTEZ" ? 9 : 7}
                ref={(m) => {
                  if (m) refsMarqueurs.current[z.cle] = m;
                }}
                pathOptions={{
                  color: c,
                  fillColor: c,
                  fillOpacity: lu ? 0.58 : 0.18,
                  weight: z.decision === "PARTEZ" ? 3 : 1.5,
                  className: z.decision === "PARTEZ" ? "marqueur-partez" : "",
                }}
              >
                <Tooltip direction="top" offset={[0, -6]}>
                  <span className="font-mono text-[0.7rem]">
                    {z.libelle}
                    {lu ? ` - ${decisionLabel(z.decision, t)}` : ` - ${t.searchZones.notRead}`}
                  </span>
                </Tooltip>
                <Popup>
                  <div className="text-sm">
                    <p className="font-mono text-[0.72rem] tracking-[0.06em]">
                      {z.libelle}
                      {z.type === "lagune" && ` (${t.map.lagoonTag})`}
                    </p>
                    <p className="text-muted-foreground">{z.region}</p>
                    {lu ? (
                      <>
                        <p className="mt-1.5">
                          <span className="font-mono font-semibold" style={{ color: c }}>
                            {decisionLabel(z.decision, t)}
                          </span>{" "}
                          - {t.map.scoreLabel} {z.score}/100
                        </p>
                        {z.sms_simple && (
                          <p className="mt-1 font-mono text-[0.72rem]">
                            "{z.sms_simple}"
                          </p>
                        )}
                        {z.sms_simple && (
                          <div className="mt-2">
                            <BoutonEcoute texte={z.sms_simple} size="sm" />
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="mt-1.5 text-muted-foreground">{t.map.unreadHint}</p>
                    )}
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}

          {point && (
            <CircleMarker
              center={point}
              radius={10}
              pathOptions={{
                color: couleurPoint,
                fillColor: couleurPoint,
                fillOpacity: 0.3,
                weight: 2.5,
              }}
            >
              <Popup>
                {chargement && (
                  <span className="font-mono text-xs">{t.map.readingSatellite}</span>
                )}
                {score && (
                  <div className="text-sm">
                    <p className="mb-1 font-mono text-[0.72rem] font-semibold tracking-[0.08em]">
                      {decisionLabel(score.decision, t)}
                    </p>
                    <p className="text-muted-foreground">{score.message}</p>
                  </div>
                )}
                {erreur && <p style={{ color: "var(--destructive)" }}>{erreur}</p>}
              </Popup>
            </CircleMarker>
          )}
        </MapContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2.5 font-mono text-[0.7rem] text-muted-foreground">
        <span>
          {nbPropices > 0
            ? t.map.favorableFooter.replace("{n}", nbPropices)
            : t.map.defaultFooter}
        </span>
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center gap-1.5 rounded border border-border bg-background/60 px-2 py-0.5 text-[0.64rem]"
            title={t.map.fusionTitle}
          >
            {t.map.fusionBadge}
          </span>
          {chargement && <CircleNotch size={15} className="animate-spin text-primary" />}
        </div>
      </div>
    </div>
  );
}
