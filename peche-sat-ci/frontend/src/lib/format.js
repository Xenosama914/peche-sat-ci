// Petits formateurs partagés. Locale fr, jamais de tiret cadratin dans le rendu.

const NBSP = " ";

export function nombre(valeur, decimales = 0) {
  if (valeur == null || Number.isNaN(valeur)) return "--";
  return valeur.toLocaleString("fr-FR", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
}

export function mesure(valeur, unite, decimales = 2) {
  if (valeur == null || Number.isNaN(valeur)) return "--";
  return `${nombre(valeur, decimales)}${NBSP}${unite}`;
}

export function dateCourte(iso) {
  if (!iso) return "--";
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function dateHeure(iso) {
  if (!iso) return "--";
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function joursDepuis(iso) {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}
