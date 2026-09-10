"""Ports de peche artisanale de Cote d'Ivoire et zone de mer associee.

Chaque port a deux points :
  - `cote`  : le debarcadere, sur la terre. Sert a formuler le SMS ("8 km SO du
              port"). Jamais interroge par le satellite.
  - `large` : le point de lecture, a une dizaine de kilometres AU LARGE, en
              pleine eau. Les produits MODIS (chlorophylle) et OISST
              (temperature) masquent les pixels terrestres et lagunaires ; un
              point pris trop pres du bord renvoie "DONNEES INDISPONIBLES".

Coordonnees : centre de la localite / du port principal, d'apres les rapports
FAO / DAP et les donnees publiques (Wikipedia, cartes). A affiner sur le quai
exact au besoin. Les ports lagunaires (Dabou, Locodjro, Adiake) sont marques
`lagune` : la lecture est faite en mer, au large de la passe la plus proche.

D'ouest en est.
"""

import math
import unicodedata

# cle -> (libelle, region, cote (lat, lon), large (lat, lon), type)
PORTS: dict[str, tuple] = {
    "tabou":            ("Tabou",                      "Bas-Sassandra", (4.423, -7.352), (4.29, -7.35), "maritime"),
    "grand-bereby":     ("Grand-Bereby",               "Bas-Sassandra", (4.646, -6.925), (4.52, -6.93), "maritime"),
    "san-pedro":        ("San Pedro",                  "Bas-Sassandra", (4.742, -6.637), (4.60, -6.63), "maritime"),
    "sassandra":        ("Sassandra",                  "Gbokle",        (4.950, -6.083), (4.82, -6.08), "maritime"),
    "fresco":           ("Fresco",                     "Gbokle",        (5.060, -5.567), (4.93, -5.56), "maritime"),
    "grand-lahou":      ("Grand-Lahou",                "Grands-Ponts",  (5.138, -5.022), (5.00, -5.02), "maritime"),
    "jacqueville":      ("Jacqueville",                "Grands-Ponts",  (5.201, -4.413), (5.07, -4.42), "maritime"),
    "dabou":            ("Dabou",                      "Grands-Ponts",  (5.323, -4.377), (5.09, -4.32), "lagune"),
    "abidjan-vridi":    ("Abidjan - Vridi / Treichville", "Abidjan",    (5.2876, -4.0129), (5.15, -4.00), "maritime"),
    "abidjan-locodjro": ("Abidjan - Locodjro (PDA)",   "Abidjan",      (5.331, -4.032), (5.15, -4.02), "lagune"),
    "grand-bassam":     ("Grand-Bassam",               "Sud-Comoe",    (5.196, -3.738), (5.07, -3.74), "maritime"),
    "adiake":           ("Adiake",                     "Sud-Comoe",    (5.286, -3.304), (5.03, -3.29), "lagune"),
    "assinie":          ("Assinie-Mafia",              "Sud-Comoe",    (5.133, -3.283), (5.02, -3.28), "maritime"),
}

# Compat : les anciens acces `ZONES[cle] -> (lat, lon, libelle)` (point large) et
# `COTE[cle] -> (lat, lon)`.
ZONES = {cle: (large[0], large[1], libelle) for cle, (libelle, _r, _c, large, _t) in PORTS.items()}
COTE = {cle: cote for cle, (_l, _r, cote, _large, _t) in PORTS.items()}

ZONE_PAR_DEFAUT = "abidjan-vridi"

# Ecritures libres rencontrees dans les inscriptions, ramenees a la cle.
ALIAS = {
    "abidjan": "abidjan-vridi",
    "abidjan sud": "abidjan-vridi",
    "vridi": "abidjan-vridi",
    "treichville": "abidjan-vridi",
    "port-bouet": "abidjan-vridi",
    "portbouet": "abidjan-vridi",
    "port bouet": "abidjan-vridi",
    "locodjro": "abidjan-locodjro",
    "attecoube": "abidjan-locodjro",
    "grand lahou": "grand-lahou",
    "grandlahou": "grand-lahou",
    "lahou": "grand-lahou",
    "lahou-kpanda": "grand-lahou",
    "san pedro": "san-pedro",
    "sanpedro": "san-pedro",
    "grand bereby": "grand-bereby",
    "grandbereby": "grand-bereby",
    "grand bassam": "grand-bassam",
    "grandbassam": "grand-bassam",
    "bassam": "grand-bassam",
    "assinie": "assinie",
    "assinie mafia": "assinie",
    "adiake": "adiake",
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
    """Retourne (cle, latitude, longitude, libelle, reconnue) pour le point large.

    Les pecheurs sont inscrits avec une zone en texte libre ("Jacqueville", mais
    aussi "Port de peche Jacqueville"). On reconnait donc aussi le nom d'un port
    CONTENU dans une phrase. `reconnue` vaut False quand rien ne correspond : on
    retombe sur le port par defaut et l'appelant doit le signaler.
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

    # 2. le nom d'un port contenu dans la phrase. Les cles les plus longues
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
    """Cap initial de (1) vers (2), ramene a un point cardinal sur 8."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dl = math.radians(lon2 - lon1)
    y = math.sin(dl) * math.cos(p2)
    x = math.cos(p1) * math.sin(p2) - math.sin(p1) * math.cos(p2) * math.cos(dl)
    angle = (math.degrees(math.atan2(y, x)) + 360) % 360
    return _CARDINAUX[round(angle / 45) % 8]


def cap_distance_depuis_cote(latitude: float, longitude: float) -> tuple[int, str, str]:
    """Depuis le debarcadere le plus proche : distance (km, arrondie) et cap
    cardinal vers (latitude, longitude). Sert au SMS code."""
    proche = min(
        COTE.items(),
        key=lambda kv: _distance_km(kv[1][0], kv[1][1], latitude, longitude),
    )
    cle, (clat, clon) = proche
    dist = _distance_km(clat, clon, latitude, longitude)
    return round(dist), _cap(clat, clon, latitude, longitude), ZONES[cle][2]


def liste_zones() -> list[dict]:
    """Les ports exposes a l'interface : point large + debarcadere + region + type."""
    return [
        {
            "cle": cle,
            "libelle": libelle,
            "region": region,
            "type": typ,
            "latitude": large[0],
            "longitude": large[1],
            "cote_latitude": cote[0],
            "cote_longitude": cote[1],
        }
        for cle, (libelle, region, cote, large, typ) in PORTS.items()
    ]
