import { useEffect, useState } from "react";
import { SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { useApp } from "@/context/AppContext";

export default function BoutonEcoute({
  texte,
  variant = "outline",
  size = "default",
}) {
  const { lang, t } = useApp();
  const [dispo, setDispo] = useState(false);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    setDispo(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (!dispo || !texte) return null;

  function basculer() {
    const synth = window.speechSynthesis;
    if (enCours) {
      synth.cancel();
      setEnCours(false);
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(texte);
    u.lang = lang === "en" ? "en-US" : "fr-FR";
    u.rate = 0.95;
    u.onend = () => setEnCours(false);
    u.onerror = () => setEnCours(false);
    setEnCours(true);
    synth.speak(u);
  }

  return (
    <Button type="button" variant={variant} size={size} onClick={basculer}>
      {enCours ? <SpeakerSlash weight="fill" /> : <SpeakerHigh weight="fill" />}
      {enCours ? t.voice.stop : t.voice.listen}
    </Button>
  );
}
