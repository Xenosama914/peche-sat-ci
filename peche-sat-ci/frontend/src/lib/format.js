const NBSP = "\u00A0";

export function nombre(valeur, decimales = 0, lang = "fr") {
  if (valeur == null || Number.isNaN(valeur)) return "--";
  return Number(valeur).toLocaleString(lang === "en" ? "en-US" : "fr-FR", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
}

export function mesure(valeur, unite, decimales = 2, lang = "fr") {
  if (valeur == null || Number.isNaN(valeur)) return "--";
  return unite ? `${nombre(valeur, decimales, lang)}${NBSP}${unite}` : nombre(valeur, decimales, lang);
}

export function dateCourte(iso, lang = "fr") {
  if (!iso) return "--";
  return new Date(iso).toLocaleDateString(lang === "en" ? "en-US" : "fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function dateHeure(iso, lang = "fr") {
  if (!iso) return "--";
  return new Date(iso).toLocaleString(lang === "en" ? "en-US" : "fr-FR", {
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
