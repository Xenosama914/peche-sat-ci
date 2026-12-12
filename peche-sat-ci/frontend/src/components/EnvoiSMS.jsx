import { useEffect, useState } from "react";
import {
  ChatDots,
  CheckCircle,
  CircleNotch,
  PaperPlaneTilt,
  PhoneCall,
} from "@phosphor-icons/react";

import { envoyerAlerteSms, envoyerAlerteVocale, listerZones } from "@/api/client";
import { useApp } from "@/context/AppContext";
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

function zonePour(pecheur, zones) {
  if (!pecheur?.zone_rattachement) return null;
  const text = sansAccent(pecheur.zone_rattachement);
  const found = zones.find(
    (z) =>
      text.includes(sansAccent(z.libelle)) ||
      sansAccent(z.libelle).includes(text)
  );
  return found?.cle || null;
}

export default function EnvoiSMS({ pecheur }) {
  const { t } = useApp();
  const [zones, setZones] = useState([]);
  const [zoneCle, setZoneCle] = useState("");
  const [canal, setCanal] = useState("sms");
  const [envoi, setEnvoi] = useState(false);
  const [resultat, setResultat] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    listerZones()
      .then(setZones)
      .catch(() => setZones([]));
  }, []);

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
      const payload = {
        pecheur_id: pecheur.id,
        zone: zone.libelle,
        latitude: zone.latitude,
        longitude: zone.longitude,
      };
      const reponse =
        canal === "voix"
          ? await envoyerAlerteVocale(payload)
          : await envoyerAlerteSms(payload);
      setResultat(reponse);
    } catch (err) {
      setErreur(err.response?.data?.detail || t.flotte.sendError);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Card className="rounded-xl">
      <CardContent className="p-5">
        <h2 className="text-[1.2rem]">{t.flotte.dispatchTitle}</h2>

        <p className="mt-2 mb-4 text-sm text-muted-foreground">
          {pecheur
            ? t.flotte.dispatchSelected
                .replace("{name}", pecheur.nom)
                .replace("{phone}", pecheur.telephone)
            : t.flotte.dispatchNone}
        </p>

        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1">
            <label className="etiquette" htmlFor="zone-envoi">
              {t.flotte.dispatchZoneLabel}
            </label>
            <Select
              value={zoneCle}
              onValueChange={setZoneCle}
              disabled={!pecheur || !zones.length}
            >
              <SelectTrigger id="zone-envoi" className="w-full">
                <SelectValue placeholder={t.meteo.zonePlaceholder} />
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

          <div className="min-w-[170px]">
            <label className="etiquette" htmlFor="canal-envoi">
              {t.flotte.dispatchChannelLabel}
            </label>
            <Select value={canal} onValueChange={setCanal} disabled={!pecheur}>
              <SelectTrigger id="canal-envoi" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sms">{t.flotte.channelSms}</SelectItem>
                <SelectItem value="voix">{t.flotte.channelVoice}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button onClick={handleEnvoyer} disabled={!pret || envoi}>
            {envoi ? (
              <CircleNotch className="animate-spin" />
            ) : canal === "voix" ? (
              <PhoneCall />
            ) : (
              <PaperPlaneTilt />
            )}
            {t.flotte.sendBtn}
          </Button>
          {resultat && <BoutonEcoute texte={enPhraseVocale(resultat.message, t)} />}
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
                  ? t.flotte.sentLive
                  : t.flotte.sentSandbox}
              </p>
              <p className="mt-2 text-sm">"{resultat.message}"</p>
              <p className="mt-2 font-mono text-[0.72rem] text-muted-foreground">
                {resultat.detail}
              </p>
              {resultat.statut === "envoye" && (
                <p className="mt-1 font-mono text-[0.72rem] text-muted-foreground">
                  {t.flotte.sentMeta
                    .replace("{id}", resultat.message_id)
                    .replace("{cost}", resultat.cout)}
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
