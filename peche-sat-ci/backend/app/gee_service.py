import datetime
import os
import tempfile

import ee

from app import zones as zones_mod
from app.config import GEE_SERVICE_ACCOUNT, GEE_KEY_FILE, GEE_KEY_JSON

_initialized = False


def _chemin_de_la_cle() -> str:
    """Le chemin du fichier de cle Earth Engine.

    En local c'est GEE_KEY_FILE. En ligne, l'hebergeur ne stocke que des variables :
    on recoit alors le contenu JSON dans GEE_KEY_JSON et on l'ecrit dans un fichier
    temporaire, lisible par le seul proprietaire du processus.
    """
    if GEE_KEY_JSON:
        fd, chemin = tempfile.mkstemp(suffix=".json", prefix="gee-key-")
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(GEE_KEY_JSON)
        os.chmod(chemin, 0o600)
        return chemin
    if not GEE_KEY_FILE:
        raise RuntimeError(
            "Aucune cle Earth Engine : renseignez GEE_KEY_FILE (chemin, en local) "
            "ou GEE_KEY_JSON (contenu du fichier, en ligne)."
        )
    return GEE_KEY_FILE


def init_gee():
    """Initialise la connexion Google Earth Engine avec le compte de service.
    Idempotent : ne relance pas l'auth si deja fait (utile avec --reload)."""
    global _initialized
    if _initialized:
        return
    credentials = ee.ServiceAccountCredentials(GEE_SERVICE_ACCOUNT, _chemin_de_la_cle())
    ee.Initialize(credentials)
    _initialized = True


# Seuils calibres a dire d'expert (proxy), pas un modele de biomasse valide.
# Chl-a haute = eau productive = poissons probables. Vent fort = danger mer.
CHLA_SEUIL_BON = 0.5  # mg/m3
CHLA_SEUIL_MOYEN = 0.15
VENT_SEUIL_DANGER = 10.0  # m/s (~36 km/h)
VENT_SEUIL_VIGILANCE = 7.0

# --- Fusion multi-source ---------------------------------------------------
# En plus de la couleur de l'eau (Chl-a), deux couches qui ne dependent PAS du
# ciel : le relief du fond (bathymetrie, statique) et un front thermique
# (gradient de SST). Elles ne "voient pas a travers les nuages" ; elles restent
# simplement lisibles quand la couche optique, elle, est masquee.
#
# Bathymetrie : ETOPO1 (NOAA). Bande "bedrock", negative sous le niveau de la
# mer. La peche artisanale a la pirogue se pratique sur le plateau continental,
# grossierement entre 15 et 250 m de fond ; plus prets du bord c'est la zone de
# ressac, plus au large on quitte le plateau.
PLATEAU_PEU_PROFOND = 15.0   # m ; en deca, zone de bord
PLATEAU_PROFOND = 120.0      # m ; coeur du plateau exploitable a la pirogue
TALUS = 250.0                # m ; au-dela, on quitte le plateau

# Front thermique : magnitude du gradient spatial de SST, en degres C par degre
# de latitude/longitude (unite de projection d'OISST). Un front concentre le
# plancton et le poisson fourrage. Seuils indicatifs, meme registre que le reste.
FRONT_LEGER = 0.15
FRONT_FORT = 0.35


NB_IMAGES_OCEAN = 20  # composite sur les N dernieres images dispo (pas une fenetre calendaire fixe :
# le catalogue GEE de NASA/OCEANDATA/MODIS-Aqua/L3SMI a des trous d'ingestion de plusieurs mois,
# une fenetre "aujourd'hui - 12 jours" peut donc tomber sur une periode totalement vide).
NB_JOURS_VENT = 5


def calculer_score(latitude: float, longitude: float, zone: str) -> dict:
    """Calcule un indice de conditions de peche (Habitat Suitability Index proxy)
    a partir de Chl-a (MODIS-Aqua), SST (NOAA OISST) et du vent de surface (NOAA GFS).
    Retourne un score 0-100 et une decision GO / ATTENDEZ / EVITEZ."""
    init_gee()

    point = ee.Geometry.Point([longitude, latitude])

    # Chl-a : NASA/OCEANDATA (Aqua et Terra) n'est plus ingere dans le catalogue GEE
    # depuis fin nov. 2025 (verifie empiriquement, pas de source de remplacement
    # fiable pour un proxy productivite calibre dans le budget du hackathon) : on
    # prend le meilleur composite disponible et on expose sa date pour rester honnete.
    chla_coll = (
        ee.ImageCollection("NASA/OCEANDATA/MODIS-Aqua/L3SMI")
        .sort("system:time_start", False)
        .limit(NB_IMAGES_OCEAN)
    )
    derniere_image_chla = chla_coll.first()
    chla = chla_coll.select("chlor_a").mean()

    # SST : NOAA OISST (CDR) est mis a jour en quasi temps reel (quelques jours de
    # retard), contrairement au produit MODIS ci-dessus. Bande "sst" encodee en
    # int16 avec un facteur d'echelle de 0.01 (convention NOAA).
    sst_coll = ee.ImageCollection("NOAA/CDR/OISST/V2_1").sort("system:time_start", False).limit(1)
    derniere_image_sst = sst_coll.first()
    sst_img = sst_coll.select("sst").mean().multiply(0.01)

    # ERA5-Land ne couvre que les terres (pixels ocean masques a null) : inutilisable
    # pour du vent en mer. GFS0P25 (NOAA) couvre le globe entier et est mis a jour
    # toutes les 6h ; forecast_hours == 0 = analyse "temps reel", pas une prevision.
    aujourdhui = datetime.date.today()
    debut_vent = (aujourdhui - datetime.timedelta(days=NB_JOURS_VENT)).isoformat()
    fin_vent = (aujourdhui + datetime.timedelta(days=1)).isoformat()
    vent = (
        ee.ImageCollection("NOAA/GFS0P25")
        .filterDate(debut_vent, fin_vent)
        .filter(ee.Filter.eq("forecast_hours", 0))
        .sort("system:time_start", False)
        .limit(1)
        .select(["u_component_of_wind_10m_above_ground", "v_component_of_wind_10m_above_ground"])
        .mean()
        .rename(["u_component_of_wind_10m", "v_component_of_wind_10m"])
    )

    # Bathymetrie (couche statique, independante du ciel) : profondeur du fond
    # au point, en metres positifs. ETOPO1 "bedrock" est negatif sous la mer.
    profondeur = None
    try:
        etopo = ee.Image("NOAA/NGDC/ETOPO1").select("bedrock")
        alt = etopo.reduceRegion(
            reducer=ee.Reducer.mean(), geometry=point, scale=1850, bestEffort=True
        ).getInfo().get("bedrock")
        if alt is not None:
            profondeur = -alt  # sous la mer -> profondeur positive
    except Exception:  # noqa: BLE001 - une couche de fusion en panne ne casse pas le score
        profondeur = None

    # Front thermique : magnitude du gradient spatial de SST. gradient() donne
    # les derivees x et y ; l'hypotenuse est l'intensite du front.
    gradient_sst = None
    try:
        grad = sst_img.gradient()
        magnitude = grad.select("x").hypot(grad.select("y"))
        gradient_sst = magnitude.reduceRegion(
            reducer=ee.Reducer.mean(), geometry=point, scale=27000, bestEffort=True
        ).getInfo().get("x")
    except Exception:  # noqa: BLE001
        gradient_sst = None

    stats_chla = chla.reduceRegion(
        reducer=ee.Reducer.mean(), geometry=point, scale=4000, bestEffort=True
    ).getInfo()
    stats_sst = sst_img.reduceRegion(
        reducer=ee.Reducer.mean(), geometry=point, scale=27000, bestEffort=True
    ).getInfo()
    stats_vent = vent.reduceRegion(
        reducer=ee.Reducer.mean(), geometry=point, scale=9000, bestEffort=True
    ).getInfo()
    date_chla = derniere_image_chla.get("system:time_start").getInfo()
    date_sst = derniere_image_sst.get("system:time_start").getInfo()

    chlor_a = stats_chla.get("chlor_a")
    sst = stats_sst.get("sst")
    u = stats_vent.get("u_component_of_wind_10m")
    v = stats_vent.get("v_component_of_wind_10m")
    vent_vitesse = (u ** 2 + v ** 2) ** 0.5 if u is not None and v is not None else None

    def _vers_date(ms):
        return datetime.datetime.fromtimestamp(ms / 1000, datetime.timezone.utc).date().isoformat() if ms else None

    resultat = _decider(
        zone,
        latitude,
        longitude,
        chlor_a,
        sst,
        vent_vitesse,
        profondeur=profondeur,
        gradient_sst=gradient_sst,
        donnees_du=_vers_date(date_chla),
    ) | {"sst_du": _vers_date(date_sst)}

    # Distance et cap depuis la cote : servent au SMS code ("8 SO V").
    distance_km, direction, _ = zones_mod.cap_distance_depuis_cote(latitude, longitude)
    return resultat | {"distance_cote_km": distance_km, "direction_cote": direction}


def _bonus_plateau(profondeur):
    """0-10 : le point est-il sur le plateau continental exploitable a la pirogue ?"""
    if profondeur is None:
        return 0, None
    if PLATEAU_PEU_PROFOND <= profondeur <= PLATEAU_PROFOND:
        return 10, "coeur du plateau"
    if PLATEAU_PROFOND < profondeur <= TALUS:
        return 5, "bord du plateau"
    if profondeur < PLATEAU_PEU_PROFOND:
        return 2, "zone de bord (peu profond)"
    return 0, "au large du plateau"


def _bonus_front(gradient_sst):
    """0-14 : intensite du front thermique (concentration de poisson fourrage)."""
    if gradient_sst is None:
        return 0, None
    if gradient_sst >= FRONT_FORT:
        return 14, "front thermique marque"
    if gradient_sst >= FRONT_LEGER:
        return 7, "front thermique leger"
    return 0, "eau thermiquement homogene"


def _decider(
    zone,
    latitude,
    longitude,
    chlor_a,
    sst,
    vent_vitesse,
    profondeur=None,
    gradient_sst=None,
    donnees_du=None,
) -> dict:
    bonus_plateau, note_plateau = _bonus_plateau(profondeur)
    bonus_front, note_front = _bonus_front(gradient_sst)
    couche_optique = chlor_a is not None  # la Chl-a est la seule couche masquee par les nuages

    base_fusion = {
        "zone": zone,
        "latitude": latitude,
        "longitude": longitude,
        "chlorophylle_mg_m3": round(chlor_a, 3) if chlor_a is not None else None,
        "sst_celsius": round(sst, 2) if sst is not None else None,
        "vent_m_s": round(vent_vitesse, 2) if vent_vitesse is not None else None,
        "profondeur_m": round(profondeur) if profondeur is not None else None,
        "gradient_sst": round(gradient_sst, 3) if gradient_sst is not None else None,
        "sur_plateau": note_plateau,
        "front_thermique": note_front,
        "couche_optique": couche_optique,
        "donnees_du": donnees_du,
    }

    # Securite (0-30) : le vent, toujours lisible (modele GFS, pas d'optique).
    if vent_vitesse is None:
        score_secu = 15
    elif vent_vitesse < VENT_SEUIL_VIGILANCE:
        score_secu = 30
    elif vent_vitesse < VENT_SEUIL_DANGER:
        score_secu = 15
    else:
        score_secu = 0

    # Le danger mer est prioritaire : vent fort => EVITEZ, meme sans le reste.
    if vent_vitesse is not None and vent_vitesse >= VENT_SEUIL_DANGER:
        return base_fusion | {
            "score": score_secu,
            "decision": "EVITEZ",
            "couleur": "rouge",
            "motif": "vent",
            "message": f"Vent fort ({vent_vitesse:.1f} m/s) : mer dangereuse pour une pirogue. Ne sortez pas aujourd'hui.",
        }

    # Couche optique masquee (nuages) ET pas de repli bathy : la, on se tait.
    if chlor_a is None and profondeur is None:
        return base_fusion | {
            "score": 0,
            "decision": "DONNEES INDISPONIBLES",
            "couleur": "gris",
            "motif": "indispo",
            "message": "Pas de donnee exploitable sur cette zone aujourd'hui (nuages, hors couverture). Reessayez demain.",
        }

    # Productivite (0-70) = Chl-a (0-46) + front thermique (0-14) + plateau (0-10).
    if chlor_a is None:
        # Nuages sur la couleur de l'eau : on garde bathymetrie + front, score degrade.
        score_prod = min(70, bonus_front + bonus_plateau)
        optique_txt = "couche optique masquee par les nuages, score sur bathymetrie et vent"
    else:
        if chlor_a >= CHLA_SEUIL_BON:
            base_chla = 46
        elif chlor_a >= CHLA_SEUIL_MOYEN:
            base_chla = 26
        else:
            base_chla = 8
        score_prod = min(70, base_chla + bonus_front + bonus_plateau)
        optique_txt = f"chl-a {chlor_a:.2f} mg/m3"

    score = score_prod + score_secu

    if score >= 66:
        decision, couleur, motif = "PARTEZ", "vert", "bon"
        message = f"Bonnes conditions en {zone} : {optique_txt}, mer praticable."
    elif score >= 35:
        decision, couleur, motif = "ATTENDEZ", "orange", "moyen"
        message = f"Conditions moyennes en {zone} ({optique_txt}). Prudence avant de partir loin."
    else:
        decision, couleur, motif = "EVITEZ", "rouge", "peu_poisson"
        message = f"Sortie peu prometteuse en {zone} aujourd'hui ({optique_txt})."

    return base_fusion | {
        "score": score,
        "decision": decision,
        "couleur": couleur,
        "motif": motif,
        "message": message,
    }
