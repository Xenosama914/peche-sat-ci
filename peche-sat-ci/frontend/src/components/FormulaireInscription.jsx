import { useEffect, useState } from "react";
import { CircleNotch, UserPlus } from "@phosphor-icons/react";
import { toast } from "sonner";

import { inscrirePecheur, listerZones } from "@/api/client";
import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CHAMPS_VIDES = { nom: "", telephone: "", type_pirogue: "", zone_rattachement: "" };

function Champ({ id, label, children }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export default function FormulaireInscription({ onInscrit }) {
  const { t } = useApp();
  const [champs, setChamps] = useState(CHAMPS_VIDES);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState(null);
  const [zones, setZones] = useState([]);

  useEffect(() => {
    listerZones()
      .then((z) => setZones(z.map((x) => x.libelle)))
      .catch(() => setZones([]));
  }, []);

  function maj(cle, valeur) {
    setChamps((c) => ({ ...c, [cle]: valeur }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setEnvoi(true);
    setErreur(null);
    try {
      const pecheur = await inscrirePecheur(champs);
      setChamps(CHAMPS_VIDES);
      toast.success(t.flotte.registerSuccessTitle.replace("{name}", pecheur.nom), {
        description: t.flotte.registerSuccessDesc,
      });
      onInscrit?.(pecheur);
    } catch (err) {
      setErreur(err.response?.data?.detail || t.flotte.registerError);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Card className="rounded-xl">
      <CardContent className="p-5">
        <h2 className="text-[1.2rem]">{t.flotte.registerTitle}</h2>
        <p className="mt-1 mb-5 text-sm text-muted-foreground">
          {t.flotte.registerSub}
        </p>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Champ id="p-nom" label={t.flotte.nameLabel}>
            <Input
              id="p-nom"
              required
              value={champs.nom}
              onChange={(e) => maj("nom", e.target.value)}
              placeholder={t.flotte.namePlaceholder}
            />
          </Champ>
          <Champ id="p-tel" label={t.flotte.phoneLabel}>
            <Input
              id="p-tel"
              required
              inputMode="tel"
              value={champs.telephone}
              onChange={(e) => maj("telephone", e.target.value)}
              placeholder={t.flotte.phonePlaceholder}
            />
          </Champ>
          <Champ id="p-pirogue" label={t.flotte.boatLabel}>
            <Input
              id="p-pirogue"
              value={champs.type_pirogue}
              onChange={(e) => maj("type_pirogue", e.target.value)}
              placeholder={t.flotte.boatPlaceholder}
            />
          </Champ>
          <Champ id="p-zone" label={t.flotte.zoneLabel}>
            <Input
              id="p-zone"
              list="zones-connues"
              value={champs.zone_rattachement}
              onChange={(e) => maj("zone_rattachement", e.target.value)}
              placeholder={t.flotte.zonePlaceholder}
            />
            <datalist id="zones-connues">
              {zones.map((z) => (
                <option key={z} value={z} />
              ))}
            </datalist>
          </Champ>

          {erreur && <p className="alerte alerte-erreur sm:col-span-2">{erreur}</p>}

          <div className="sm:col-span-2">
            <Button type="submit" disabled={envoi}>
              {envoi ? <CircleNotch className="animate-spin" /> : <UserPlus />}
              {t.flotte.registerBtn}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
