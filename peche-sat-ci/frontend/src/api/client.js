import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const client = axios.create({ baseURL: API_BASE_URL });

// ---- pêcheurs ----
export const listerPecheurs = () =>
  client.get("/api/pecheurs").then((r) => r.data);

export const inscrirePecheur = (payload) =>
  client.post("/api/pecheurs", payload).then((r) => r.data);

// ---- lecture de la mer ----
export const obtenirScore = (latitude, longitude, zone) =>
  client
    .get("/api/score", { params: { latitude, longitude, zone } })
    .then((r) => r.data);

// Zones connues du moteur (nom, libellé, coordonnées au large).
export const listerZones = () =>
  client.get("/api/cron/zones").then((r) => r.data);

// Indice de confiance terrain par zone (agrégation des retours pêcheurs).
export const obtenirConfianceZones = () =>
  client.get("/api/retours/confiance-zones").then((r) => r.data);

// Aperçu de tous les ports pour la carte : dernière lecture connue (rapide).
export const obtenirApercuZones = () =>
  client.get("/api/zones/apercu").then((r) => r.data);

// Relit la mer sur tous les ports (lent, ~1 min) et met à jour l'aperçu.
export const rafraichirZones = () =>
  client.post("/api/zones/rafraichir").then((r) => r.data);

// ---- SMS / voix ----
export const envoyerAlerteSms = (payload) =>
  client.post("/api/sms/alerte", payload).then((r) => r.data);

export const envoyerAlerteVocale = (payload) =>
  client.post("/api/send-voice", payload).then((r) => r.data);

// ---- réglages : langue du message, canal (SMS ou voix) ----
export const obtenirParametres = () =>
  client.get("/api/parametres").then((r) => r.data);

export const enregistrerParametres = (payload) =>
  client.put("/api/parametres", payload).then((r) => r.data);

// ---- espace coopérative ----
const CLE_JETON = "peche-sat-ci.jeton";

export const stockerJeton = (jeton) => localStorage.setItem(CLE_JETON, jeton);
export const supprimerJeton = () => localStorage.removeItem(CLE_JETON);
export const obtenirJeton = () => localStorage.getItem(CLE_JETON);

export const connexionCooperative = (email, motDePasse) =>
  client
    .post("/api/auth/connexion", { email, mot_de_passe: motDePasse })
    .then((r) => r.data);

export const obtenirTableauBordCooperative = () =>
  client
    .get("/api/cooperative/tableau-de-bord", {
      headers: { Authorization: `Bearer ${obtenirJeton()}` },
    })
    .then((r) => r.data);

export default client;
