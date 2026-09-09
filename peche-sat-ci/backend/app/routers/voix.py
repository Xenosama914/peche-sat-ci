"""Alerte vocale (IVR) : le mot du matin lu a voix haute.

Meme contenu que le SMS, meme journalisation dans `alertes` (avec statut_sms
prefixe "voix:"), mais via le service Voice d'Africa's Talking. Voir
`sms_service.envoyer_voix` pour l'etat du provisionnement (simule tant qu'un
numero appelant AT n'est pas configure).
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.gee_service import calculer_score
from app.models import Alerte, Pecheur
from app.routers.parametres import lire_parametres
from app.schemas import AlerteVoixIn, AlerteVoixOut
from app.sms_service import construire_message, envoyer_voix

router = APIRouter(tags=["voix"])


@router.post("/api/send-voice", response_model=AlerteVoixOut)
def envoyer_alerte_vocale(payload: AlerteVoixIn, db: Session = Depends(get_db)):
    pecheur = db.get(Pecheur, payload.pecheur_id)
    if not pecheur:
        raise HTTPException(status_code=404, detail="Pecheur introuvable")

    try:
        score = calculer_score(payload.latitude, payload.longitude, payload.zone)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"Erreur Google Earth Engine : {exc}")

    langue = lire_parametres(db)["langue_sms"]
    texte = construire_message(score["decision"], score["zone"], score["message"], langue)
    resultat = envoyer_voix(pecheur.telephone, texte)

    db.add(
        Alerte(
            pecheur_id=pecheur.id,
            cooperative_id=pecheur.cooperative_id,
            zone=score["zone"],
            latitude=payload.latitude,
            longitude=payload.longitude,
            decision=score["decision"],
            score=score["score"],
            chlorophylle_mg_m3=score.get("chlorophylle_mg_m3"),
            sst_celsius=score.get("sst_celsius"),
            vent_m_s=score.get("vent_m_s"),
            statut_sms=f"voix:{resultat['statut']}",
            message=texte,
        )
    )
    db.commit()

    return AlerteVoixOut(
        statut=resultat["statut"],
        canal="voix",
        destinataire=resultat["destinataire"],
        message=texte,
        detail=resultat["detail"],
    )
