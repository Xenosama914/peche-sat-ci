"""Zones de sortie de la flotte artisanale ivoirienne.

Les pecheurs sont rattaches a une zone par un simple nom (Pecheur.zone_rattachement).
L'envoi matinal a besoin de coordonnees pour interroger le satellite, d'ou cette table.

Chaque point est place a une dizaine de kilometres AU LARGE du site de debarquement,
jamais sur la cote : les produits MODIS (chlorophylle) et OISST (temperature) masquent
les pixels terrestres, et un point pris sur la plage renvoie systematiquement
"DONNEES INDISPONIBLES".
"""

import math
import unicodedata

# nom canonique -> (latitude, longitude, libelle affiche)
ZONES = {
    "abidjan": (5.10, -3.98, "Abidjan Sud"),
    "assinie": (5.00, -3.47, "Assinie"),
    "jacqueville": (5.05, -4.42, "Jacqueville"),
    "grand-lahou": (5.00, -5.02, "Grand-Lahou"),
    "fresco": (4.95, -5.57, "Fresco"),
    "sassandra": (4.83, -6.09, "Sassandra"),
    "san-pedro": (4.62, -6.63, "San Pedro"),
    "tabou": (4.30, -7.36, "Tabou"),
}

# Point de debarquement approximatif sur la cote, en regard de chaque zone.
# Sert uniquement a formuler le SMS code (distance + cap vers le point vise) ;
# jamais interroge par le satellite.
COTE = {
    "abidjan": (5.25, -3.96),
    "assinie": (5.13, -3.28),
    "jacqueville": (5.20, -4.41),
    "grand-lahou": (5.14, -5.02),
    "fresco": (5.10, -5.57),
    "sassandra": (4.95, -6.08),
    "san-pedro": (4.75, -6.64),
    "tabou": (4.42, -7.35),
}

ZONE_PAR_DEFAUT = "abidjan"

# Ecritures courantes rencontrees dans les inscriptions, ramenees au nom canonique.
ALIAS = {
    "abidjan sud": "abidjan",
    "vridi": "abidjan",
    "port-bouet": "abidjan",
    "portbouet": "abidjan",
    "abidjan-vridi": "abidjan",
    "grand lahou": "grand-lahou",
    "grandlahou": "grand-lahou",
    "san pedro": "san-pedro",
    "sanpedro": "san-pedro",
    "san-pedro": "san-pedro",
}


def normaliser(nom: str | None) -> str:
    """Minuscules, sans accents, espaces reduits : 'San Pédro ' -> 'san pedro'."""
    if not nom:
        return ""
    sans_accent = "".join(
        c for c in unicodedata.normalize("NFD", nom) if unicodedata.category(c) != "Mn"
    )
    return " ".join(sans_accent.lower().split())


def resoudre(nom: str | None) -> tuple[str, float, float, str, bool]:
    """Retourne (cle, latitude, longitude, libelle, reconnue).

    Les pecheurs sont inscrits avec une zone en texte libre : "Jacqueville", mais
    aussi "Port de peche Jacqueville" ou "Port de peche d'Abidjan". On reconnait
    donc aussi le nom d'une zone CONTENU dans une phrase, sinon un pecheur de
    Jacqueville recevrait la lecture de la mer d'Abidjan, ce qui est pire que pas
    de message du tout.

    `reconnue` vaut False quand rien ne correspond : on retombe sur Abidjan et
    l'appelant doit le signaler plutot que de laisser croire que la lecture
    concerne la bonne zone.
    """
    texte = normaliser(nom)
    if not texte:
        lat, lon, libelle = ZONES[ZONE_PAR_DEFAUT]
        return ZONE_PAR_DEFAUT, lat, lon, libelle, False

    # 1. correspondance exacte, alias compris
    cle = ALIAS.get(texte, texte.replace(" ", "-"))
    if cle in ZONES:
        lat, lon, libelle = ZONES[cle]
        return cle, lat, lon, libelle, True

    # 2. le nom d'une zone contenu dans la phrase. Les cles les plus longues
    #    d'abord, pour que "grand lahou" gagne contre un eventuel "lahou".
    candidats: list[tuple[str, str]] = []
    for zone_cle in ZONES:
        candidats.append((zone_cle.replace("-", " "), zone_cle))
    for alias, zone_cle in ALIAS.items():
        candidats.append((alias, zone_cle))
    for aiguille, zone_cle in sorted(candidats, key=lambda c: len(c[0]), reverse=True):
        if aiguille in texte:
            lat, lon, libelle = ZONES[zone_cle]
            return zone_cle, lat, lon, libelle, True

    lat, lon, libelle = ZONES[ZONE_PAR_DEFAUT]
    return ZONE_PAR_DEFAUT, lat, lon, libelle, False


_CARDINAUX = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"]


def _distance_km(lat1, lon1, lat2, lon2) -> float:
    """Distance grand-cercle, formule de haversine."""
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def _cap(lat1, lon1, lat2, lon2) -> str:
    """Cap initial de (1) vers (2), ramene a un point cardinal sur 8 : N, NE, ... NO."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dl = math.radians(lon2 - lon1)
    y = math.sin(dl) * math.cos(p2)
    x = math.cos(p1) * math.sin(p2) - math.sin(p1) * math.cos(p2) * math.cos(dl)
    angle = (math.degrees(math.atan2(y, x)) + 360) % 360
    return _CARDINAUX[round(angle / 45) % 8]


def cap_distance_depuis_cote(latitude: float, longitude: float) -> tuple[int, str, str]:
    """Depuis le point de debarquement le plus proche, distance (km, arrondie) et
    cap cardinal vers (latitude, longitude). Sert au SMS code."""
    proche = min(
        COTE.items(),
        key=lambda kv: _distance_km(kv[1][0], kv[1][1], latitude, longitude),
    )
    cle, (clat, clon) = proche
    dist = _distance_km(clat, clon, latitude, longitude)
    return round(dist), _cap(clat, clon, latitude, longitude), ZONES[cle][2]


def liste_zones() -> list[dict]:
    """Les zones exposees a l'interface, pour que personne ne saisisse un nom au hasard."""
    return [
        {"cle": cle, "libelle": libelle, "latitude": lat, "longitude": lon}
        for cle, (lat, lon, libelle) in ZONES.items()
    ]
