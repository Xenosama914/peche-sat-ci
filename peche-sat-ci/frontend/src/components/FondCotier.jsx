import { Marker, Pane, Polygon, Polyline } from "react-leaflet";
import L from "leaflet";

// Trait de côte simplifié du Libéria au Ghana, d'ouest en est [lat, lng].
const COTE = [
  [6.35, -10.9], [6.0, -10.25], [5.55, -9.6], [5.15, -9.0], [4.85, -8.45], [4.55, -7.9],
  [4.37, -7.55], [4.42, -7.38], [4.6, -6.95], [4.75, -6.62], [4.9, -6.3], [4.98, -6.08],
  [5.05, -5.75], [5.12, -5.4], [5.13, -5.02], [5.17, -4.6], [5.22, -4.2], [5.25, -4.0],
  [5.2, -3.74], [5.14, -3.3], [5.09, -3.08], [4.98, -2.7], [4.78, -2.2], [4.82, -1.85],
  [5.0, -1.45], [5.12, -1.1], [5.38, -0.6], [5.55, -0.15], [5.75, 0.45], [6.1, 1.2], [6.25, 1.7],
];
const TERRE = [...COTE, [10.5, 1.7], [10.5, -11.2], [6.5, -11.2]];

const FRONTIERES = [
  // Cavally (Libéria)
  [[4.37, -7.55], [4.9, -7.6], [5.5, -7.45], [6.0, -8.1], [6.5, -8.4], [7.2, -8.3], [7.6, -8.45], [8.2, -8.2]],
  // Ghana
  [[5.09, -3.08], [5.6, -3.0], [6.1, -3.2], [6.7, -3.25], [7.4, -3.0], [8.2, -2.75], [9.4, -2.7]],
];


const etiquette = (texte, classe = "") =>
  L.divIcon({ className: `etiquette-carte ${classe}`, html: texte, iconSize: null });

export default function FondCotier() {
  return (
    <Pane name="fond-cotier" style={{ zIndex: 150 }}>
      <Polygon
        positions={TERRE}
        interactive={false}
        pathOptions={{
          color: "var(--carte-cote)",
          weight: 1.4,
          fillColor: "var(--carte-terre)",
          fillOpacity: 1,
        }}
      />
      {FRONTIERES.map((f, i) => (
        <Polyline
          key={`f${i}`}
          positions={f}
          interactive={false}
          pathOptions={{ color: "var(--carte-frontiere)", weight: 1, dashArray: "4 4" }}
        />
      ))}
      <Marker pane="fond-cotier" interactive={false} position={[5.95, -5.5]} icon={etiquette("Côte d'Ivoire")} />
      <Marker pane="fond-cotier" interactive={false} position={[6.0, -9.3]} icon={etiquette("Libéria")} />
      <Marker pane="fond-cotier" interactive={false} position={[6.0, -1.9]} icon={etiquette("Ghana")} />
      <Marker pane="fond-cotier" interactive={false} position={[3.35, -5.6]} icon={etiquette("Golfe de Guinée", "mer")} />
    </Pane>
  );
}
