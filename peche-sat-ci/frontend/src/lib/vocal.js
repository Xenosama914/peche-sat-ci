// Transforme un SMS (complet ou codé) en une phrase lisible à voix haute par la
// synthèse vocale. Le SMS codé « PECHE-SAT: 8 SO V » ne se lit pas tel quel : on
// le déplie en français parlé, comme le ferait la personne au porte-voix.

const DIRECTIONS = {
  N: "Nord",
  NE: "Nord-Est",
  E: "Est",
  SE: "Sud-Est",
  S: "Sud",
  SO: "Sud-Ouest",
  O: "Ouest",
  NO: "Nord-Ouest",
};

const COULEURS = { V: "vert", O: "orange", R: "rouge", "-": "indisponible" };

export function enPhraseVocale(texte) {
  if (!texte) return "";
  const code = texte.match(/^PECHE-SAT:\s*(\S+)\s+(\S+)\s+(\S)/i);
  if (code) {
    const [, dist, dir, coul] = code;
    const km = dist === "?" ? "distance inconnue" : `${dist} kilomètres`;
    const cap = DIRECTIONS[dir.toUpperCase()] || dir;
    const feu = COULEURS[coul.toUpperCase()] || coul;
    return `Pêche-Sat CI. ${km} vers le ${cap}. Feu ${feu}.`;
  }
  return texte;
}
