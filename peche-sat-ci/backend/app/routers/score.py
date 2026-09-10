from fastapi import APIRouter, HTTPException

from app.gee_service import calculer_score
from app.schemas import ScoreOut
from app.sms_service import construire_message

router = APIRouter(prefix="/api/score", tags=["score"])


@router.get("", response_model=ScoreOut)
def obtenir_score(latitude: float, longitude: float, zone: str = "Zone selectionnee"):
    try:
        resultat = calculer_score(latitude, longitude, zone)
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Erreur Google Earth Engine : {exc}",
        )
    # Apercu du SMS reellement envoye au pecheur (langue par defaut : francais).
    resultat["sms_simple"] = construire_message(resultat, "francais")
    return resultat
