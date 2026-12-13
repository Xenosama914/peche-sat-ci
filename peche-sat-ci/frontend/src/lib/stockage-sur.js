// Certains contextes (iframe isolée, navigation privée stricte) refusent
// localStorage et lèvent une exception à la lecture. On le remplace alors
// par un stockage en mémoire pour que l'espace s'affiche quand même.
function memoire() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}

try {
  const cle = "__peche-sat-ci-test__";
  window.localStorage.setItem(cle, "1");
  window.localStorage.removeItem(cle);
} catch {
  try {
    Object.defineProperty(window, "localStorage", { value: memoire(), configurable: true });
  } catch {
    /* rien de plus à faire */
  }
}
