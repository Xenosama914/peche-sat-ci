import logging
import traceback
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.config import ORIGINES_AUTORISEES
from app import demo
from app.database import Base, SessionLocal, engine
from app.gee_service import init_gee
from app.routers import (
    apercu,
    auth,
    cooperative,
    cron,
    inbound,
    inscription,
    parametres,
    pecheurs,
    score,
    sms,
    voix,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Cree les tables manquantes (dont catch_logs et parametres, nouvelles).
    # create_all est idempotent mais n'ALTERE jamais une table existante :
    # l'ajout de colonnes se fait ci-dessous, explicitement et de facon sure.
    Base.metadata.create_all(bind=engine)

    # Colonne ajoutee apres coup a une table deja en service. "IF NOT EXISTS"
    # (PostgreSQL >= 9.6) rend l'operation rejouable sans risque a chaque boot.
    with engine.begin() as cx:
        cx.execute(
            text(
                "ALTER TABLE pecheurs "
                "ADD COLUMN IF NOT EXISTS zone_validee VARCHAR"
            )
        )

    # Site de demonstration : base remise dans un etat propre et credible a
    # chaque demarrage (voir app/demo.py). Sans DONNEES_DEMO, rien n'est touche.
    if demo.actif():
        db = SessionLocal()
        try:
            demo.reinitialiser(db)
        except Exception:
            db.rollback()
            logging.getLogger("peche-sat").exception("Echec du chargement des donnees de demonstration")
        finally:
            db.close()

    init_gee()
    yield


app = FastAPI(title="Peche-Sat CI API", lifespan=lifespan)

journal = logging.getLogger("peche-sat")


# ORDRE IMPORTANT : le middleware ajoute en dernier est le plus externe. Ce
# rattrapage doit donc etre declare AVANT le CORS, pour que la reponse d'erreur
# qu'il fabrique traverse encore le CORS et reparte avec ses en-tetes.
#
# Sans lui, une exception non rattrapee remonte au-dessus du CORS : le navigateur
# recoit une reponse sans en-tete d'origine et annonce "blocked by CORS policy".
# On cherche alors une panne de CORS qui n'existe pas, pendant que la vraie
# erreur reste invisible. Ici l'erreur revient lisible, cote navigateur comme
# dans les journaux Render.
@app.middleware("http")
async def rattraper_les_erreurs(request: Request, call_next):
    try:
        return await call_next(request)
    except Exception:
        journal.error("Erreur non rattrapee sur %s %s\n%s", request.method, request.url.path, traceback.format_exc())
        return JSONResponse(
            status_code=500,
            content={"detail": "Erreur interne du serveur. Le detail est dans les journaux du moteur."},
        )


app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINES_AUTORISEES,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(pecheurs.router)
app.include_router(score.router)
app.include_router(apercu.router)
app.include_router(sms.router)
app.include_router(voix.router)
app.include_router(inbound.router)
app.include_router(parametres.router)
app.include_router(auth.router)
app.include_router(cooperative.router)
app.include_router(cron.router)
app.include_router(inscription.router)


@app.get("/api/sante")
def sante():
    return {"statut": "ok"}
