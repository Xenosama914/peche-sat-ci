import { useEffect, useState } from "react";
import { CheckCircle, ChatDots, CircleNotch, PaperPlaneTilt } from "@phosphor-icons/react";

import { envoyerAlerteSms, listerZones } from "@/api/client";
import { enPhraseVocale } from "@/lib/vocal";
import BoutonEcoute from "@/components/BoutonEcoute";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function sansAccent(s) {
  return (s || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

// Devine la zone d'un pêcheur à partir de son texte libre de rattachement.
function zonePour(pecheur, zones) {
  if (!pecheur?.zone_rattachement) return null;
  const t = sansAccent(pecheur.zone_rattachement);
  const trouve = zones.find(
    (z) => t.includes(sansAccent(z.libelle)) || sansAccent(z.libelle).includes(t),
  );
  return trouve?.cle || null;
}

export default function EnvoiSMS({ pecheur }) {
  const [zones, setZones] = useState([]);
  const [zoneCle, setZoneCle] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [resultat, setResultat] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    listerZones()
      .then(setZones)
      .catch(() => setZones([]));
  }, []);

  // À chaque changement de pêcheur (ou quand les zones arrivent), on présélectionne
  // la zone de rattachement du pêcheur, sinon la première.
  useEffect(() => {
    if (!zones.length) return;
    setResultat(null);
    setErreur(null);
    setZoneCle(zonePour(pecheur, zones) || zones[0].cle);
  }, [pecheur, zones]);

  const zone = zones.find((z) => z.cle === zoneCle) || null;
  const pret = Boolean(pecheur && zone);

  async function handleEnvoyer() {
    setEnvoi(true);
    setErreur(null);
    setResultat(null);
    try {
      const reponse = await envoyerAlerteSms({
        pecheur_id: pecheur.id,
        zone: zone.libelle,
        latitude: zone.latitude,
        longitude: zone.longitude,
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
          {pecheur ? (
            <>
              Le message partira vers{" "}
              <span className="font-medium text-foreground">{pecheur.nom}</span>{" "}
              <span className="font-mono text-[0.85rem]">({pecheur.telephone})</span>, pour
              la zone choisie ci-dessous. L'envoi matinal, lui, part seul chaque matin.
            </>
          ) : (
            "Choisissez d'abord un pêcheur dans la liste ci-dessus (cliquez sur sa ligne)."
          )}
        </p>

        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label className="etiquette" htmlFor="zone-envoi">
              Zone à lire
            </label>
            <Select value={zoneCle} onValueChange={setZoneCle} disabled={!pecheur || !zones.length}>
              <SelectTrigger id="zone-envoi" className="w-full">
                <SelectValue placeholder="Choisir une zone" />
              </SelectTrigger>
              <SelectContent>
                {zones.map((z) => (
                  <SelectItem key={z.cle} value={z.cle}>
                    {z.libelle}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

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
