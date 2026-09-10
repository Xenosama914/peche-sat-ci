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
import { COULEUR_CARTE } from "@/lib/statut";
import BoutonEcoute from "@/components/BoutonEcoute";

// Centré bas, au large : le geste utile est de cliquer EN MER, donc la mer
// occupe la carte et les ports s'alignent dans le tiers haut.
const CENTRE = [4.55, -5.1];

function GestionClic({ onClic }) {
  useMapEvents({
    click(e) {
      onClic(e.latlng);
    },
  });
  return null;
}

// Amène la carte sur un port quand la recherche en choisit un, et ouvre sa bulle.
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
  hauteur = 460,
  zones = [],
  portFocus = null,
  propicesUniquement = false,
}) {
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
      const resultat = await obtenirScore(latlng.lat, latlng.lng, "Point sélectionné");
      setScore(resultat);
      onScore?.(resultat);
    } catch (err) {
      setErreur(
        err.response?.data?.detail || "Impossible de contacter le service satellite.",
      );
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
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div style={{ height: hauteur }} className="w-full">
        <MapContainer center={CENTRE} zoom={7} className="h-full w-full">
          {/* Fond clair « Light Gray Canvas » d'Esri : neutre, sans clé d'API,
              il laisse ressortir les pastilles de zones. Une seconde couche
              pose les noms de lieux. Ordre des axes : {z}/{y}/{x}. */}
          <TileLayer
            attribution='Tuiles &copy; <a href="https://www.esri.com">Esri</a>'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
            maxZoom={16}
          />
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
            maxZoom={16}
          />
          <GestionClic onClic={handleClic} />
          <AllerAuPort port={portChoisi} refsMarqueurs={refsMarqueurs} />

          {/* Les ports : une pastille par zone, verte quand la pêche est propice. */}
          {affichees.map((z) => {
            const c = couleurDe(z.couleur);
            const lu = Boolean(z.decision);
            return (
              <CircleMarker
                key={z.cle}
                center={[z.latitude, z.longitude]}
                radius={z.decision === "PARTEZ" ? 9 : 7}
                ref={(m) => {
                  if (m) refsMarqueurs.current[z.cle] = m;
                }}
                pathOptions={{
                  color: c,
                  fillColor: c,
                  fillOpacity: lu ? 0.55 : 0.15,
                  weight: z.decision === "PARTEZ" ? 3 : 1.5,
                }}
              >
                <Tooltip direction="top" offset={[0, -6]}>
                  <span className="font-mono text-[0.7rem]">
                    {z.libelle}
                    {lu ? ` — ${z.decision}` : " — non lu"}
                  </span>
                </Tooltip>
                <Popup>
                  <div className="text-sm">
                    <p className="font-mono text-[0.72rem] tracking-[0.06em]">
                      {z.libelle}
                      {z.type === "lagune" && " · lagune"}
                    </p>
                    <p className="text-muted-foreground">{z.region}</p>
                    {lu ? (
                      <>
                        <p className="mt-1.5">
                          <span
                            className="font-mono"
                            style={{ color: c }}
                          >
                            {z.decision}
                          </span>{" "}
                          — score {z.score}/100
                        </p>
                        {z.sms_simple && (
                          <p className="mt-1 font-mono text-[0.72rem]">
                            « {z.sms_simple} »
                          </p>
                        )}
                        {z.sms_simple && (
                          <div className="mt-1.5">
                            <BoutonEcoute texte={z.sms_simple} size="sm" />
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="mt-1.5 text-muted-foreground">
                        Pas encore lue aujourd'hui. Lancez « Lire les zones ».
                      </p>
                    )}
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}

          {/* Le point cliqué librement en mer : lecture fraîche et complète. */}
          {point && (
            <CircleMarker
              center={point}
              radius={10}
              pathOptions={{
                color: couleurPoint,
                fillColor: couleurPoint,
                fillOpacity: 0.28,
                weight: 2.5,
              }}
            >
              <Popup>
                {chargement && (
                  <span className="font-mono text-xs">Lecture du satellite...</span>
                )}
                {score && (
                  <div className="text-sm">
                    <p className="mb-1 font-mono text-[0.72rem] tracking-[0.08em]">
                      {score.decision}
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
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2.5 font-mono text-[0.7rem] tracking-[0.08em] text-muted-foreground uppercase">
        <span>
          {nbPropices > 0
            ? `${nbPropices} zone${nbPropices > 1 ? "s" : ""} propice${nbPropices > 1 ? "s" : ""} (vert) · cliquez la mer pour sonder un autre point`
            : "Cliquez une zone en mer pour la sonder"}
        </span>
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center gap-1.5 rounded border border-border bg-background/60 px-1.5 py-0.5 text-[0.62rem] normal-case"
            title="Le score croise la couleur de l'eau (Chl-a), un front thermique (gradient SST), le relief du fond (bathymétrie) et le vent. Sous les nuages, bathymétrie et vent restent lisibles."
          >
            ◆ Fusion multi-source
          </span>
          {chargement && <CircleNotch size={15} className="animate-spin text-primary" />}
        </div>
      </div>
    </div>
  );
}
