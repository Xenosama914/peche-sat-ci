import { useState } from "react";
import { CircleNotch, UserPlus } from "@phosphor-icons/react";
import { toast } from "sonner";

import { inscrirePecheur } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CHAMPS_VIDES = { nom: "", telephone: "", type_pirogue: "", zone_rattachement: "" };

// Zones connues du moteur. Un pêcheur rattaché hors de cette liste recevrait la
// lecture d'une autre mer, donc on propose au lieu de laisser deviner.
const ZONES = [
  "Abidjan",
  "Assinie",
  "Jacqueville",
  "Grand-Lahou",
  "Fresco",
  "Sassandra",
  "San Pédro",
  "Tabou",
];

function Champ({ id, label, children }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export default function FormulaireInscription({ onInscrit }) {
  const [champs, setChamps] = useState(CHAMPS_VIDES);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState(null);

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
      toast.success(`${pecheur.nom} est inscrit`, {
        description: "Il recevra son mot au prochain envoi matinal.",
      });
      onInscrit?.(pecheur);
    } catch (err) {
      setErreur(err.response?.data?.detail || "L'inscription a échoué. Réessayez.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Card>
      <CardContent className="p-5">
        <h2 className="text-[1.2rem]">Inscrire un pêcheur</h2>
        <p className="mt-1 mb-5 text-sm text-muted-foreground">
          Il recevra son mot chaque matin.
        </p>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Champ id="p-nom" label="Nom complet">
            <Input
              id="p-nom"
              required
              value={champs.nom}
              onChange={(e) => maj("nom", e.target.value)}
              placeholder="Kouassi Yao"
            />
          </Champ>
          <Champ id="p-tel" label="Téléphone">
            <Input
              id="p-tel"
              required
              inputMode="tel"
              value={champs.telephone}
              onChange={(e) => maj("telephone", e.target.value)}
              placeholder="07 00 00 00 00"
            />
          </Champ>
          <Champ id="p-pirogue" label="Type de pirogue">
            <Input
              id="p-pirogue"
              value={champs.type_pirogue}
              onChange={(e) => maj("type_pirogue", e.target.value)}
              placeholder="Pirogue motorisée"
            />
          </Champ>
          <Champ id="p-zone" label="Zone de sortie">
            <Input
              id="p-zone"
              list="zones-connues"
              value={champs.zone_rattachement}
              onChange={(e) => maj("zone_rattachement", e.target.value)}
              placeholder="Jacqueville"
            />
            <datalist id="zones-connues">
              {ZONES.map((z) => (
                <option key={z} value={z} />
              ))}
            </datalist>
          </Champ>

          {erreur && <p className="alerte alerte-erreur sm:col-span-2">{erreur}</p>}

          <div className="sm:col-span-2">
            <Button type="submit" disabled={envoi}>
              {envoi ? <CircleNotch className="animate-spin" /> : <UserPlus />}
              Inscrire
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
