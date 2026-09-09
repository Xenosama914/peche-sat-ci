"""Reglages de l'envoi : langue du message et canal (SMS ou voix).

Stockes en table cle/valeur (`parametres`), lus par l'envoi matinal avant de
partir. Deux valeurs par defaut si rien n'a jamais ete enregistre :
francais / sms.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Parametre
from app.schemas import ParametresIn, ParametresOut

router = APIRouter(prefix="/api/parametres", tags=["parametres"])

DEFAUTS = {"langue_sms": "francais", "canal": "sms", "format_sms": "complet"}


def lire_parametres(db: Session) -> dict:
    """Les reglages actuels, completes par les valeurs par defaut."""
    valeurs = dict(DEFAUTS)
    for p in db.query(Parametre).all():
        if p.cle in valeurs:
            valeurs[p.cle] = p.valeur
    return valeurs


@router.get("", response_model=ParametresOut)
def obtenir(db: Session = Depends(get_db)):
    return ParametresOut(**lire_parametres(db))


@router.put("", response_model=ParametresOut)
def enregistrer(payload: ParametresIn, db: Session = Depends(get_db)):
    for cle, valeur in payload.model_dump().items():
        ligne = db.get(Parametre, cle)
        if ligne:
            ligne.valeur = valeur
        else:
            db.add(Parametre(cle=cle, valeur=valeur))
    db.commit()
    return ParametresOut(**lire_parametres(db))
