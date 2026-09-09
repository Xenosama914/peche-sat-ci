import { useState } from "react";
import { CheckCircle, ChatDots, CircleNotch, PaperPlaneTilt } from "@phosphor-icons/react";

import { envoyerAlerteSms } from "@/api/client";
import { enPhraseVocale } from "@/lib/vocal";
import BoutonEcoute from "@/components/BoutonEcoute";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function EnvoiSMS({ pecheur, point }) {
  const [envoi, setEnvoi] = useState(false);
  const [resultat, setResultat] = useState(null);
  const [erreur, setErreur] = useState(null);

  const pret = Boolean(pecheur && point);

  async function handleEnvoyer() {
    setEnvoi(true);
    setErreur(null);
    setResultat(null);
    try {
      const reponse = await envoyerAlerteSms({
        pecheur_id: pecheur.id,
        zone: "Point sélectionné",
        latitude: point.lat,
        longitude: point.lng,
      });
      setResultat(reponse);
    } catch (err) {
      setErreur(err.response?.data?.detail || "Échec de l'envoi de l'alerte SMS.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Card>
      <CardContent className="p-5">
        <h2 className="text-[1.2rem]">Prévenir un pêcheur maintenant</h2>

        <p className="mt-2 mb-4 text-sm text-muted-foreground">
          {pret ? (
            <>
              Le message partira vers{" "}
              <span className="text-foreground">{pecheur.nom}</span> au{" "}
              <span className="font-mono text-[0.85rem]">{pecheur.telephone}</span>, pour la
              zone sondée sur la carte d'accueil.
            </>
          ) : (
            "Choisissez un pêcheur dans la liste, puis sondez un point sur la carte d'accueil. L'envoi matinal, lui, part seul chaque matin."
          )}
        </p>

        <div className="flex flex-wrap gap-2">
          <Button onClick={handleEnvoyer} disabled={!pret || envoi}>
            {envoi ? <CircleNotch className="animate-spin" /> : <PaperPlaneTilt />}
            Envoyer l'alerte
          </Button>
          {resultat && <BoutonEcoute texte={enPhraseVocale(resultat.message)} />}
        </div>

        {resultat && (
          <div
            className={`alerte mt-4 ${
              resultat.statut === "envoye" ? "alerte-ok" : "alerte-attente"
            }`}
          >
            {resultat.statut === "envoye" ? (
              <CheckCircle size={16} className="mt-0.5 shrink-0" weight="fill" />
            ) : (
              <ChatDots size={16} className="mt-0.5 shrink-0" weight="fill" />
            )}
            <div>
              <p className="font-mono text-[0.7rem] tracking-[0.08em] uppercase">
                {resultat.statut === "envoye"
                  ? "SMS envoyé"
                  : "Simulation, mode bac à sable"}
              </p>
              <p className="mt-2 text-sm">« {resultat.message} »</p>
              <p className="mt-2 font-mono text-[0.72rem] text-muted-foreground">
                {resultat.detail}
              </p>
              {resultat.statut === "envoye" && (
                <p className="mt-1 font-mono text-[0.72rem] text-muted-foreground">
                  ID {resultat.message_id}, coût {resultat.cout}
                </p>
              )}
            </div>
          </div>
        )}
        {erreur && <p className="alerte alerte-erreur mt-4">{erreur}</p>}
      </CardContent>
    </Card>
  );
}
