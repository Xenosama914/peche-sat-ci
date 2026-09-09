import { useState } from "react";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMapEvents,
} from "react-leaflet";
import { CircleNotch } from "@phosphor-icons/react";

import { obtenirScore } from "@/api/client";
import { COULEUR_CARTE } from "@/lib/statut";

// Centré au sud de la côte : le geste utile est de cliquer EN MER, donc la mer
// occupe la carte.
const CENTRE = [4.85, -4.6];

function GestionClic({ onClic }) {
  useMapEvents({
    click(e) {
      onClic(e.latlng);
    },
  });
  return null;
}

export default function CarteScore({ onScore, hauteur = 440 }) {
  const [point, setPoint] = useState(null);
  const [score, setScore] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState(null);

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

  const couleur = score ? COULEUR_CARTE[score.couleur] || COULEUR_CARTE.gris : COULEUR_CARTE.gris;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div style={{ height: hauteur }} className="w-full">
        <MapContainer center={CENTRE} zoom={8} className="h-full w-full">
          {/* Fond « Dark Gray Canvas » d'Esri : sombre par nature, sans clé
              d'API, et il reste discret sous les marqueurs de score. Le fond
              CARTO « dark_all » utilisé avant exige désormais une clé et se
              couvre d'un filigrane sans elle. Ordre des axes : {z}/{y}/{x}. */}
          <TileLayer
            attribution='Tuiles &copy; <a href="https://www.esri.com">Esri</a>'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
            maxZoom={16}
          />
          <GestionClic onClic={handleClic} />
          {point && (
            <CircleMarker
              center={point}
              radius={10}
              pathOptions={{
                color: couleur,
                fillColor: couleur,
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
      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5 font-mono text-[0.7rem] tracking-[0.08em] text-muted-foreground uppercase">
        <span>Cliquez une zone en mer pour la sonder</span>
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
