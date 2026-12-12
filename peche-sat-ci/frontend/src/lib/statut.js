export const DECISIONS = {
  PARTEZ: {
    key: "PARTEZ",
    jeton: "var(--statut-partez)",
    puce: "puce puce-go",
    ton: "partez",
  },
  ATTENDEZ: {
    key: "ATTENDEZ",
    jeton: "var(--statut-attendez)",
    puce: "puce puce-attente",
    ton: "attendez",
  },
  EVITEZ: {
    key: "EVITEZ",
    jeton: "var(--statut-evitez)",
    puce: "puce puce-stop",
    ton: "evitez",
  },
  "DONNEES INDISPONIBLES": {
    key: "DONNEES INDISPONIBLES",
    jeton: "var(--statut-neutre)",
    puce: "puce puce-neutre",
    ton: "neutre",
  },
};

export const DECISION_INCONNUE = {
  key: "INCONNU",
  jeton: "var(--statut-neutre)",
  puce: "puce puce-neutre",
  ton: "neutre",
};

export function decision(nom) {
  return DECISIONS[nom] || DECISION_INCONNUE;
}

export function decisionLabel(nom, t) {
  const key = (DECISIONS[nom] || DECISION_INCONNUE).key;
  return t?.decisions?.[key] || nom || "--";
}

export const COULEUR_CARTE = {
  vert: "var(--statut-partez)",
  orange: "var(--statut-attendez)",
  rouge: "var(--statut-evitez)",
  gris: "var(--statut-neutre)",
};
