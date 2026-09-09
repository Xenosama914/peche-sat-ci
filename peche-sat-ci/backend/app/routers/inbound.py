"""SMS entrants : le retour d'experience du pecheur.

Le pecheur repond au message du matin par un chiffre :
  1 = beaucoup de poisson, 2 = moyen, 3 = rien.
Africa's Talking transmet cette reponse en POST (form-urlencoded) sur le
webhook ci-dessous. Chaque retour est journalise dans `catch_logs`. Un "1"
marque en plus la zone comme validee sur la fiche du pecheur.

L'indice de confiance d'une zone n'est PAS un modele : c'est l'agregation de
ces retours, ponderee par leur recence. Verite terrain, crowdsourcee.
"""

import datetime
import urllib.parse

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app import zones
from app.database import get_db
from app.models import CatchLog, Pecheur
from app.schemas import ConfianceZone, SMSEntrantOut
from app.sms_service import normaliser_telephone

router = APIRouter(tags=["inbound"])

# Chiffre recu -> reponse normalisee.
CODES = {"1": "beaucoup", "2": "moyen", "3": "rien"}

# Fenetre et demi-vie de la ponderation par recence (jours).
FENETRE_JOURS = 45
VALEUR = {"beaucoup": 1.0, "moyen": 0.5, "rien": 0.0}


@router.post("/api/inbound-sms", response_model=SMSEntrantOut)
async def sms_entrant(request: Request, db: Session = Depends(get_db)):
    # Africa's Talking poste en application/x-www-form-urlencoded. On parse le
    # corps brut plutot que via request.form(), pour ne pas dependre de
    # python-multipart. On tolere aussi un corps JSON (tests, rejeu manuel).
    brut = (await request.body()).decode("utf-8", errors="replace")
    champs: dict[str, str] = {}
    if brut.strip().startswith("{"):
        import json

        try:
            champs = {k: str(v) for k, v in json.loads(brut).items()}
        except json.JSONDecodeError:
            champs = {}
    else:
        champs = {k: v[0] for k, v in urllib.parse.parse_qs(brut).items()}

    expediteur = (champs.get("from") or "").strip()
    texte = (champs.get("text") or "").strip()

    if not expediteur:
        return SMSEntrantOut(recu=False, detail="Champ 'from' absent.")

    cible = normaliser_telephone(expediteur)
    pecheur = next(
        (p for p in db.query(Pecheur).all() if normaliser_telephone(p.telephone) == cible),
        None,
    )
    if not pecheur:
        return SMSEntrantOut(recu=False, detail=f"Aucun pecheur au numero {cible}.")

    premier = texte.split()[0] if texte else ""
    reponse = CODES.get(premier, premier or "vide")

    _, _, _, libelle, _ = zones.resoudre(pecheur.zone_rattachement)

    db.add(CatchLog(pecheur_id=pecheur.id, zone=libelle, reponse=reponse))
    if reponse == "beaucoup":
        pecheur.zone_validee = libelle
    db.commit()

    return SMSEntrantOut(
        recu=True,
        pecheur=pecheur.nom,
        zone=libelle,
        reponse=reponse,
        detail="Retour enregistre." + (" Zone validee." if reponse == "beaucoup" else ""),
    )


@router.get("/api/retours/confiance-zones", response_model=list[ConfianceZone])
def confiance_zones(db: Session = Depends(get_db)):
    """Indice de confiance terrain par zone : part ponderee de bons retours."""
    depuis = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=FENETRE_JOURS)
    maintenant = datetime.datetime.now(datetime.timezone.utc)

    lignes = db.query(CatchLog).filter(CatchLog.date >= depuis).all()
    par_zone: dict[str, list[CatchLog]] = {}
    for l in lignes:
        par_zone.setdefault(l.zone or "", []).append(l)

    sortie = []
    for z in zones.liste_zones():
        retours = par_zone.get(z["libelle"], [])
        notes = [r for r in retours if r.reponse in VALEUR]
        if notes:
            poids_total = 0.0
            valeur_ponderee = 0.0
            for r in notes:
                age = (maintenant - r.date).days if r.date else FENETRE_JOURS
                poids = max(0.0, 1.0 - age / FENETRE_JOURS)
                poids_total += poids
                valeur_ponderee += poids * VALEUR[r.reponse]
            indice = round(100 * valeur_ponderee / poids_total) if poids_total else 0
        else:
            indice = 0
        sortie.append(
            ConfianceZone(
                cle=z["cle"],
                libelle=z["libelle"],
                latitude=z["latitude"],
                longitude=z["longitude"],
                indice_confiance=indice,
                retours=len(retours),
            )
        )
    return sortie
