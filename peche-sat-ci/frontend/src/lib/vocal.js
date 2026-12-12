export function enPhraseVocale(texte, t) {
  if (!texte) return "";
  const code = texte.match(/^PECHE-SAT:\s*(\S+)\s+(\S+)\s+(\S)/i);
  if (code && t?.voice) {
    const [, dist, dir, coul] = code;
    const km =
      dist === "?" ? t.voice.unknownDist : `${dist} ${t.voice.kmUnit}`;
    const cap = t.voice.directions[dir.toUpperCase()] || dir;
    const feu = t.voice.colors[coul.toUpperCase()] || coul;
    return t.voice.speechTemplate
      .replace("{km}", km)
      .replace("{dir}", cap)
      .replace("{color}", feu);
  }
  return texte;
}
