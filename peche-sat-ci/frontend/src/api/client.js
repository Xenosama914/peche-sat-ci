import axios from "axios";
import {
  DEMO_CONFIANCE,
  DEMO_DASHBOARD,
  DEMO_PECHEURS,
  DEMO_PORTS,
  synthScore,
} from "./demoData";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "https://peche-sat-ci-moteur.onrender.com";

const client = axios.create({ baseURL: API_BASE_URL, timeout: 12000 });

let modeListener = null;
export const setApiModeListener = (fn) => {
  modeListener = fn;
};

const markLive = () => modeListener?.("live");
const markDemo = () => modeListener?.("demo");

const DEMO_STORAGE_PECHEURS = "peche-sat-ci.demo.pecheurs";
const DEMO_STORAGE_PARAMS = "peche-sat-ci.demo.params";

function readDemoPecheurs() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_PECHEURS);
    return raw ? JSON.parse(raw) : DEMO_PECHEURS;
  } catch {
    return DEMO_PECHEURS;
  }
}

export async function verifierSante() {
  try {
    const res = await client.get("/api/sante", { timeout: 5000 });
    markLive();
    return res.data;
  } catch {
    markDemo();
    return null;
  }
}

// ---- pêcheurs ----
export const listerPecheurs = async () => {
  try {
    const r = await client.get("/api/pecheurs");
    markLive();
    return r.data;
  } catch {
    markDemo();
    return readDemoPecheurs();
  }
};

export const inscrirePecheur = async (payload) => {
  try {
    const r = await client.post("/api/pecheurs", payload);
    markLive();
    return r.data;
  } catch {
    markDemo();
    const list = readDemoPecheurs();
    const created = {
      id: Date.now(),
      ...payload,
      statut: "actif",
      date_inscription: new Date().toISOString(),
    };
    const next = [created, ...list];
    localStorage.setItem(DEMO_STORAGE_PECHEURS, JSON.stringify(next));
    return created;
  }
};

// ---- lecture de la mer ----
export const obtenirScore = async (latitude, longitude, zone) => {
  try {
    const r = await client.get("/api/score", { params: { latitude, longitude, zone } });
    markLive();
    return r.data;
  } catch {
    markDemo();
    return synthScore(latitude, longitude, zone);
  }
};

export const listerZones = async () => {
  try {
    const r = await client.get("/api/cron/zones");
    markLive();
    return r.data;
  } catch {
    markDemo();
    return DEMO_PORTS;
  }
};

export const obtenirConfianceZones = async () => {
  try {
    const r = await client.get("/api/retours/confiance-zones");
    markLive();
    return r.data;
  } catch {
    markDemo();
    return DEMO_CONFIANCE;
  }
};

export const obtenirApercuZones = async () => {
  try {
    const r = await client.get("/api/zones/apercu");
    markLive();
    return r.data;
  } catch {
    markDemo();
    return {
      zones: DEMO_PORTS,
      calcule_le: new Date().toISOString(),
      rafraichissement: false,
    };
  }
};

export const rafraichirZones = async () => {
  try {
    const r = await client.post("/api/zones/rafraichir");
    markLive();
    return r.data;
  } catch {
    markDemo();
    return {
      zones: DEMO_PORTS,
      calcule_le: new Date().toISOString(),
      rafraichissement: false,
    };
  }
};

// ---- SMS / voix ----
export const envoyerAlerteSms = async (payload) => {
  try {
    const r = await client.post("/api/sms/alerte", payload);
    markLive();
    return r.data;
  } catch {
    markDemo();
    const s = synthScore(payload.latitude, payload.longitude, payload.zone);
    return {
      statut: "simule",
      message: s.sms_simple,
      detail: "Simulation locale hors connexion moteur",
    };
  }
};

export const envoyerAlerteVocale = async (payload) => {
  try {
    const r = await client.post("/api/send-voice", payload);
    markLive();
    return r.data;
  } catch {
    markDemo();
    const s = synthScore(payload.latitude, payload.longitude, payload.zone);
    return {
      statut: "simule",
      message: s.sms_simple,
      detail: "Appel IVR simulé hors connexion moteur",
    };
  }
};

// ---- réglages ----
export const obtenirParametres = async () => {
  try {
    const r = await client.get("/api/parametres");
    markLive();
    return r.data;
  } catch {
    markDemo();
    try {
      const saved = localStorage.getItem(DEMO_STORAGE_PARAMS);
      if (saved) return JSON.parse(saved);
    } catch {
      /* ignore */
    }
    return { langue_sms: "francais", format_sms: "complet", canal: "sms" };
  }
};

export const enregistrerParametres = async (payload) => {
  try {
    const r = await client.put("/api/parametres", payload);
    markLive();
    return r.data;
  } catch {
    markDemo();
    localStorage.setItem(DEMO_STORAGE_PARAMS, JSON.stringify(payload));
    return payload;
  }
};

// ---- espace coopérative ----
const CLE_JETON = "peche-sat-ci.jeton";
export const stockerJeton = (jeton) => localStorage.setItem(CLE_JETON, jeton);
export const supprimerJeton = () => localStorage.removeItem(CLE_JETON);
export const obtenirJeton = () => localStorage.getItem(CLE_JETON);

export const connexionCooperative = async (email, motDePasse) => {
  try {
    const r = await client.post("/api/auth/connexion", {
      email,
      mot_de_passe: motDePasse,
    });
    markLive();
    return r.data;
  } catch (err) {
    if (err.response?.status === 401) throw err;
    markDemo();
    return { jeton: "demo-token-coop-abidjan" };
  }
};

export const obtenirTableauBordCooperative = async () => {
  const token = obtenirJeton();
  if (token === "demo-token-coop-abidjan") {
    return DEMO_DASHBOARD;
  }
  try {
    const r = await client.get("/api/cooperative/tableau-de-bord", {
      headers: { Authorization: `Bearer ${token}` },
    });
    markLive();
    return r.data;
  } catch (err) {
    if (err.response?.status === 401) throw err;
    markDemo();
    return DEMO_DASHBOARD;
  }
};

// Demande d'inscription venue du site public. Le moteur peut dormir : on ne
// fait jamais échouer le formulaire pour lui, l'email reste le filet.
export const envoyerDemandeInscription = async (payload) => {
  const { data } = await client.post("/api/inscription", payload, { timeout: 20000 });
  return data;
};

export default client;
