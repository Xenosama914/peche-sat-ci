import { useEffect, useState } from "react";
import { SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

// Lit l'alerte a voix haute avec la synthese vocale native du navigateur
// (SpeechSynthesis). Aucun service tiers, aucun cout : c'est ce qu'un porte-voix
// sur la plage ferait du message. Rien n'est simule cote serveur.
export default function BoutonEcoute({ texte, variant = "outline", size = "default" }) {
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
    u.lang = "fr-FR";
    u.rate = 0.95;
    u.onend = () => setEnCours(false);
    u.onerror = () => setEnCours(false);
    setEnCours(true);
    synth.speak(u);
  }

  return (
    <Button type="button" variant={variant} size={size} onClick={basculer}>
      {enCours ? <SpeakerSlash weight="fill" /> : <SpeakerHigh weight="fill" />}
      {enCours ? "Arrêter" : "Écouter l'alerte (vocale)"}
    </Button>
  );
}
