"""Jeu de donnees de demonstration, fixe et reproductible.

Le site public sert de vitrine : un jury, un recruteur ou une cooperative qui
se connecte a l'espace de demonstration doit y trouver une flotte credible,
pas des essais de developpement. Ce module remet la base dans un etat connu :

  - une cooperative de demonstration (le compte affiche sur la page de connexion) ;
  - 24 pecheurs fictifs repartis sur les ports de la cote ivoirienne ;
  - 30 jours d'alertes du matin et les retours des pecheurs (1/2/3) qui vont avec.

Les noms sont fictifs. Les numeros sont volontairement masques
(« +225 07 •• •• 48 12 ») : ils ne correspondent a personne, ne peuvent pas
recevoir de SMS, et l'envoi matinal les reconnait pour ne jamais rien leur
envoyer (voir `est_numero_demo`).

Les dates sont calculees a partir d'aujourd'hui : le tableau de bord (fenetres
de 14 et 30 jours) reste rempli quel que soit le jour du redemarrage. Le tirage
est seme : a date egale, les chiffres sont toujours les memes.

Activation : variable d'environnement DONNEES_DEMO=1 sur le moteur. La base est
alors reinitialisee a chaque demarrage (et un service gratuit redemarre souvent),
ce qui efface aussi ce que des visiteurs auraient pu ajouter entre-temps.
Les demandes d'inscription venues de la vitrine ne sont JAMAIS touchees.
"""

import datetime
import logging
import os
import random

from sqlalchemy.orm import Session

from app import zones
from app.auth import hacher_mot_de_passe
from app.models import Alerte, CatchLog, Cooperative, Pecheur

journal = logging.getLogger("peche-sat.demo")

COOP_EMAIL = "admin@coop-abidjan.ci"
COOP_MOT_DE_PASSE = "coop-abidjan"
COOP_NOM = "Coopérative Pêche Artisanale Abidjan"

MASQUE = "••"

MOTORISEE = "Pirogue motorisée"
RAMES = "Pirogue à rames"
MIXTE = "Pirogue mixte"

# (nom, cle du port, type de pirogue, actif)
PECHEURS = [
    ("Kouassi Yao", "abidjan-vridi", MOTORISEE, True),
    ("Kwame Mensah", "abidjan-vridi", MOTORISEE, True),
    ("Aka Bamba", "abidjan-vridi", RAMES, True),
    ("Sékou Diomandé", "abidjan-locodjro", RAMES, True),
    ("Lassina Coulibaly", "abidjan-locodjro", MIXTE, True),
    ("Brou Gnagne", "grand-bassam", MIXTE, True),
    ("Kofi Asante", "grand-bassam", MOTORISEE, True),
    ("Kacou Ehui", "assinie", MOTORISEE, True),
    ("Ehouman N'Dri", "adiake", RAMES, True),
    ("Ahoua Assémien", "jacqueville", MOTORISEE, True),
    ("Ebenezer Quaye", "jacqueville", MOTORISEE, True),
    ("Achi Atsé", "dabou", RAMES, True),
    ("Moussa Traoré", "dabou", RAMES, False),
    ("Koffi Ahoussi", "grand-lahou", MIXTE, True),
    ("Amani Yao", "grand-lahou", MOTORISEE, True),
    ("Joseph Annan", "fresco", MOTORISEE, True),
    ("Okou Gnakouri", "fresco", RAMES, True),
    ("Tapé Gnahoré", "sassandra", MOTORISEE, True),
    ("Djédjé Zadi", "san-pedro", MOTORISEE, True),
    ("N'Guessan Konan", "san-pedro", MIXTE, True),
    ("Ibrahim Dosso", "grand-bereby", MOTORISEE, True),
    ("Bly Gnépo", "grand-bereby", RAMES, False),
    ("Isaac Boateng", "tabou", MOTORISEE, True),
    ("Nestor Wayoro", "tabou", MIXTE, True),
]

# Productivite moyenne de chaque zone (score de base, 0-100).
BASE_ZONE = {
    "tabou": 70,
    "grand-bereby": 72,
    "san-pedro": 66,
    "sassandra": 58,
    "fresco": 61,
    "grand-lahou": 63,
    "jacqueville": 71,
    "dabou": 57,
    "abidjan-vridi": 64,
    "abidjan-locodjro": 55,
    "grand-bassam": 52,
    "adiake": 56,
    "assinie": 62,
}

MESSAGES = {
    "PARTEZ": "PECHE-SAT VERT. {zone}. Vous pouvez pecher. La mer est calme.",
    "ATTENDEZ": "PECHE-SAT ORANGE. {zone}. Attention aujourd'hui. Restez pres du bord.",
    "EVITEZ": "PECHE-SAT ROUGE. {zone}. Ne partez pas. La mer est dangereuse.",
}

JOURS = 30


def actif() -> bool:
    return os.getenv("DONNEES_DEMO", "").strip().lower() in {"1", "true", "oui", "yes", "reinitialiser"}


def est_numero_demo(telephone: str | None) -> bool:
    """Un numero masque n'appartient a personne : on ne lui envoie jamais rien."""
    return bool(telephone) and MASQUE in telephone


def _numero(rng: random.Random) -> str:
    prefixe = rng.choice(["01", "05", "07"])
    return f"+225 {prefixe} {MASQUE} {MASQUE} {rng.randint(10, 99)} {rng.randint(10, 99)}"


def _decision(score: int) -> str:
    if score >= 66:
        return "PARTEZ"
    if score >= 35:
        return "ATTENDEZ"
    return "EVITEZ"


def reinitialiser(db: Session) -> dict:
    """Efface pecheurs, alertes et retours, puis recharge le jeu de demonstration."""
    rng = random.Random(2026)
    maintenant = datetime.datetime.now(datetime.timezone.utc)
    aujourdhui = maintenant.replace(hour=3, minute=30, second=0, microsecond=0)
    if aujourdhui > maintenant:
        aujourdhui -= datetime.timedelta(days=1)

    db.query(CatchLog).delete(synchronize_session=False)
    db.query(Alerte).delete(synchronize_session=False)
    db.query(Pecheur).delete(synchronize_session=False)

    coop = db.query(Cooperative).filter(Cooperative.email == COOP_EMAIL).first()
    if not coop:
        coop = Cooperative(email=COOP_EMAIL, mot_de_passe_hash=hacher_mot_de_passe(COOP_MOT_DE_PASSE))
        db.add(coop)
    coop.nom = COOP_NOM
    coop.plan = "pilote"
    coop.statut_abonnement = "actif"
    db.flush()

    pecheurs = []
    for nom, cle, pirogue, est_actif in PECHEURS:
        anciennete = rng.randint(45, 240)
        p = Pecheur(
            nom=nom,
            telephone=_numero(rng),
            type_pirogue=pirogue,
            zone_rattachement=zones.PORTS[cle][0],
            statut="actif" if est_actif else "inactif",
            date_inscription=aujourdhui - datetime.timedelta(days=anciennete, hours=rng.randint(-2, 8)),
            cooperative_id=coop.id,
        )
        db.add(p)
        pecheurs.append((p, cle))
    db.flush()

    # Meteo commune a toute la cote, jour par jour (un coup de vent touche tout le littoral).
    # La plupart des jours sont praticables ; quelques coups de vent (mousson,
    # grains) ferment la mer pour tout le monde.
    coups_de_vent = {3, 4, 11, 19, 26}
    meteo = {
        j: rng.randint(-38, -28) if j in coups_de_vent else rng.randint(-12, 12)
        for j in range(JOURS)
    }

    nb_alertes = 0
    nb_retours = 0
    derniere_bonne_zone: dict[int, str] = {}
    for j in reversed(range(JOURS)):  # du plus ancien au plus recent
        jour = aujourdhui - datetime.timedelta(days=j)
        scores_zone = {
            cle: max(15, min(95, base + meteo[j] + rng.randint(-12, 12)))
            for cle, base in BASE_ZONE.items()
        }
        for rang, (p, cle) in enumerate(pecheurs):
            if p.statut != "actif" or p.date_inscription > jour or rng.random() > 0.93:
                continue
            score = scores_zone[cle]
            decision = _decision(score)
            libelle = zones.PORTS[cle][0]
            envoi = jour + datetime.timedelta(seconds=8 + rang * 3 + rng.randint(0, 2))
            db.add(
                Alerte(
                    pecheur_id=p.id,
                    cooperative_id=coop.id,
                    zone=libelle,
                    latitude=zones.PORTS[cle][3][0],
                    longitude=zones.PORTS[cle][3][1],
                    decision=decision,
                    score=score,
                    chlorophylle_mg_m3=round(0.25 + score / 120 + rng.uniform(-0.05, 0.05), 2),
                    sst_celsius=round(rng.uniform(26.0, 28.4), 1),
                    vent_m_s=round(max(1.5, (100 - score) / 9 + rng.uniform(-0.8, 0.8)), 1),
                    statut_sms="envoye" if rng.random() > 0.04 else "echec",
                    message=MESSAGES[decision].format(zone=libelle),
                    date_envoi=envoi,
                )
            )
            nb_alertes += 1

            # Le soir, une partie des pecheurs repond 1 / 2 / 3.
            if decision == "PARTEZ" and rng.random() < 0.38:
                reponse = rng.choices(["beaucoup", "moyen", "rien"], weights=[62, 28, 10])[0]
            elif decision == "ATTENDEZ" and rng.random() < 0.18:
                reponse = rng.choices(["beaucoup", "moyen", "rien"], weights=[18, 52, 30])[0]
            else:
                continue
            db.add(
                CatchLog(
                    pecheur_id=p.id,
                    zone=libelle,
                    reponse=reponse,
                    date=jour + datetime.timedelta(hours=14, minutes=rng.randint(0, 240)),
                )
            )
            nb_retours += 1
            if reponse == "beaucoup":
                derniere_bonne_zone[p.id] = libelle

    for p, _ in pecheurs:
        p.zone_validee = derniere_bonne_zone.get(p.id)

    db.commit()
    bilan = {"pecheurs": len(pecheurs), "alertes": nb_alertes, "retours": nb_retours}
    journal.warning("Donnees de demonstration rechargees : %s", bilan)
    return bilan
