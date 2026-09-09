// Source unique pour la façon dont une décision se montre partout dans l'app :
// libellé, couleur de jeton, classe de puce héritée, variante de badge shadcn.
// Le moteur renvoie PARTEZ / ATTENDEZ / EVITEZ / DONNEES INDISPONIBLES.

export const DECISIONS = {
  PARTEZ: {
    libelle: "Partez",
    jeton: "var(--statut-partez)",
    puce: "puce puce-go",
    ton: "partez",
  },
  ATTENDEZ: {
    libelle: "Attendez",
    jeton: "var(--statut-attendez)",
    puce: "puce puce-attente",
    ton: "attendez",
  },
  EVITEZ: {
    libelle: "Évitez",
    jeton: "var(--statut-evitez)",
    puce: "puce puce-stop",
    ton: "evitez",
  },
  "DONNEES INDISPONIBLES": {
    libelle: "Données indisponibles",
    jeton: "var(--statut-neutre)",
    puce: "puce puce-neutre",
    ton: "neutre",
  },
};

export const DECISION_INCONNUE = {
  libelle: "Inconnu",
  jeton: "var(--statut-neutre)",
  puce: "puce puce-neutre",
  ton: "neutre",
};

export function decision(nom) {
  return DECISIONS[nom] || DECISION_INCONNUE;
}

// Couleur d'un point de carte à partir du champ `couleur` du moteur.
export const COULEUR_CARTE = {
  vert: "var(--statut-partez)",
  orange: "var(--statut-attendez)",
  rouge: "var(--statut-evitez)",
  gris: "var(--statut-neutre)",
};
