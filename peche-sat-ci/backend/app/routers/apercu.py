"""Apercu des zones pour la carte d'accueil.

`GET /api/zones/apercu` : la liste des ports avec leur derniere lecture connue
(depuis la table zone_scores). Rapide, aucun appel satellite.

`POST /api/zones/rafraichir` : relit la mer sur tous les ports, sequentiellement
(Earth Engine est lent et sous quota), et met a jour zone_scores. Prend ~1 min.
L'envoi matinal alimente la meme table, donc en usage normal la carte est deja
a jour chaque matin.
"""

import concurrent.futures
import datetime
import logging

from fastapi import APIRouter, BackgroundTasks, Depends
from sqlalchemy.orm import Session

from app import zones
from app.database import SessionLocal, get_db
from app.gee_service import calculer_score
from app.models import ZoneScore
from app.schemas import ApercuZone, ApercuZones
from app.sms_service import construire_message

router = APIRouter(prefix="/api/zones", tags=["zones"])
journal = logging.getLogger("peche-sat")

# Au-dela de cet age, la lecture est affichee comme "ancienne" cote interface.
FRAICHEUR_HEURES = 18

# Etat du rafraichissement en tache de fond (13 lectures Earth Engine, ~2 min :
# trop long pour une requete HTTP synchrone sur un hebergement gratuit).
_travail = {"en_cours": False, "debut": None, "fini_le": None}

# Delai maximal d'une lecture de zone ; au-dela on passe a la suivante.
DELAI_ZONE_S = 55
# Duree maximale du travail complet ; garde-fou contre un drapeau bloque.
DELAI_TOTAL = datetime.timedelta(minutes=8)


def _rafraichissement_actif() -> bool:
    """En cours, et pas depuis trop longtemps (un processus tue laisserait
    sinon le drapeau bloque a True)."""
    if not _travail["en_cours"]:
        return False
    debut = _travail["debut"]
    if debut and datetime.datetime.now(datetime.timezone.utc) - debut > DELAI_TOTAL:
        _travail["en_cours"] = False
        return False
    return True


def enregistrer_zone_score(db: Session, cle: str, libelle: str, score: dict) -> None:
    """Cree ou met a jour la ligne zone_scores d'un port. Reutilise par le cron."""
    ligne = db.get(ZoneScore, cle) or ZoneScore(cle=cle)
    ligne.libelle = libelle
    ligne.score = score.get("score")
    ligne.decision = score.get("decision")
    ligne.couleur = score.get("couleur")
    ligne.motif = score.get("motif")
    ligne.chlorophylle_mg_m3 = score.get("chlorophylle_mg_m3")
    ligne.sst_celsius = score.get("sst_celsius")
    ligne.vent_m_s = score.get("vent_m_s")
    ligne.profondeur_m = score.get("profondeur_m")
    ligne.sms_simple = construire_message(score, "francais")
    ligne.calcule_le = datetime.datetime.now(datetime.timezone.utc)
    db.add(ligne)


def _assembler(db: Session) -> ApercuZones:
    lignes = {z.cle: z for z in db.query(ZoneScore).all()}
    maintenant = datetime.datetime.now(datetime.timezone.utc)
    limite = maintenant - datetime.timedelta(hours=FRAICHEUR_HEURES)

    zones_out = []
    calcule_max = None
    for p in zones.liste_zones():
        z = lignes.get(p["cle"])
        calcule_le = z.calcule_le if z else None
        if calcule_le and (calcule_max is None or calcule_le > calcule_max):
            calcule_max = calcule_le
        zones_out.append(
            ApercuZone(
                cle=p["cle"],
                libelle=p["libelle"],
                region=p["region"],
                type=p["type"],
                latitude=p["latitude"],
                longitude=p["longitude"],
                cote_latitude=p["cote_latitude"],
                cote_longitude=p["cote_longitude"],
                score=z.score if z else None,
                decision=z.decision if z else None,
                couleur=z.couleur if z else None,
                motif=z.motif if z else None,
                sms_simple=z.sms_simple if z else None,
                calcule_le=calcule_le,
                ancienne=bool(calcule_le and calcule_le < limite),
            )
        )
    return ApercuZones(
        zones=zones_out,
        calcule_le=calcule_max,
        rafraichissement=_rafraichissement_actif(),
    )


@router.get("/apercu", response_model=ApercuZones)
def apercu(db: Session = Depends(get_db)):
    return _assembler(db)


def _lire_zone_avec_delai(p: dict):
    """calculer_score borne dans le temps : un appel Earth Engine qui pend ne
    doit pas figer tout le rafraichissement (ni le drapeau `en_cours`)."""
    ex = concurrent.futures.ThreadPoolExecutor(max_workers=1)
    fut = ex.submit(calculer_score, p["latitude"], p["longitude"], p["libelle"])
    try:
        return fut.result(timeout=DELAI_ZONE_S)
    finally:
        ex.shutdown(wait=False, cancel_futures=True)


def _relire_tous():
    """Relit la mer sur tous les ports. Tourne en tache de fond, avec sa propre
    session : la requete HTTP qui l'a lancee est deja repartie."""
    db = SessionLocal()
    limite = datetime.datetime.now(datetime.timezone.utc) + DELAI_TOTAL
    try:
        for p in zones.liste_zones():
            if datetime.datetime.now(datetime.timezone.utc) > limite:
                journal.warning("Rafraichir : delai total depasse, arret")
                break
            try:
                score = _lire_zone_avec_delai(p)
            except Exception as exc:  # noqa: BLE001 - un port en echec n'arrete pas les autres
                journal.warning("Rafraichir zone %s : %s", p["cle"], exc)
                continue
            enregistrer_zone_score(db, p["cle"], p["libelle"], score)
            db.commit()
    finally:
        db.close()
        _travail["en_cours"] = False
        _travail["fini_le"] = datetime.datetime.now(datetime.timezone.utc)


@router.post("/rafraichir", response_model=ApercuZones)
def rafraichir(taches: BackgroundTasks, db: Session = Depends(get_db)):
    """Lance la relecture en tache de fond et renvoie tout de suite l'apercu
    actuel. L'interface interroge /apercu jusqu'a ce que `rafraichissement`
    repasse a false."""
    if not _rafraichissement_actif():
        _travail["en_cours"] = True
        _travail["debut"] = datetime.datetime.now(datetime.timezone.utc)
        taches.add_task(_relire_tous)
    return _assembler(db)
