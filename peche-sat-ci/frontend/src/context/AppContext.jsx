import { createContext, useContext, useEffect, useState } from "react";
import { getCopy } from "@/i18n/translations";

const AppContext = createContext(null);

const KEY_LANG = "peche-sat-ci.lang";
const KEY_THEME = "peche-sat-ci.theme";

export function AppProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem(KEY_LANG);
    if (saved === "fr" || saved === "en") return saved;
    return navigator.language?.toLowerCase().startsWith("en") ? "en" : "fr";
  });

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem(KEY_THEME);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });

  // "live" when connected to FastAPI engine, "demo" when backend is asleep/offline
  const [apiMode, setApiMode] = useState("live");

  const t = getCopy(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.pageTitle;
    localStorage.setItem(KEY_LANG, lang);
  }, [lang, t.pageTitle]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem(KEY_THEME, theme);
  }, [theme]);

  const toggleLang = () => setLang((prev) => (prev === "fr" ? "en" : "fr"));
  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        theme,
        setTheme,
        toggleTheme,
        apiMode,
        setApiMode,
        t,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
