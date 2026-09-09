import http.client
import json
import re
import ssl
import urllib.parse

from app.config import AT_USERNAME, AT_API_KEY, AT_SENDER_ID

SEGMENT_MAX = 160  # GSM-7, un segment
AT_HOST = "api.sandbox.africastalking.com" if AT_USERNAME == "sandbox" else "api.africastalking.com"
AT_VOICE_NUMBER = None  # numero appelant AT Voice (non provisionne sur le bac a sable)

# Mot de decision par langue. "francais" est la reference.
#
# "nouchi" : registre parle ivoirien, volontairement du francais simplifie et
# non ambigu (PARS / ATTENDS / SORS PAS), pas du nouchi invente.
# "fante" : le corps reste en francais tant qu'un locuteur fante n'a pas valide
# les formulations. On ne met jamais devant un pecheur des mots qu'on n'est pas
# sur de comprendre. Le mecanisme (choix de langue de bout en bout) est en place.
DECISION_PAR_LANGUE = {
    "francais": {"PARTEZ": "PARTEZ", "ATTENDEZ": "ATTENDEZ", "EVITEZ": "EVITEZ"},
    "nouchi": {"PARTEZ": "PARS", "ATTENDEZ": "ATTENDS", "EVITEZ": "SORS PAS"},
    "fante": {"PARTEZ": "PARTEZ", "ATTENDEZ": "ATTENDEZ", "EVITEZ": "EVITEZ"},
}


# SMS code : ultra-court, pour un pecheur qui ne lit pas couramment. Un tiers
# lui apprend une fois la grille (distance en km, cap sur 8 points, couleur) et
# il la reconnait ensuite d'un coup d'oeil.
#   "PECHE-SAT: 8 SO V"  ->  8 km au sud-ouest, feu vert.
# On ecrit "PECHE-SAT" sans accent : le circonflexe ferait basculer le SMS en
# UCS-2 (70 caracteres, plus cher). En GSM-7 le message tient large en 1 segment.
COULEUR_CODE = {"PARTEZ": "V", "ATTENDEZ": "O", "EVITEZ": "R"}


def construire_message_code(decision: str, distance_km: int | None, direction: str | None) -> str:
    coul = COULEUR_CODE.get(decision, "-")
    dist = "?" if distance_km is None else str(distance_km)
    direction = direction or "?"
    return f"PECHE-SAT: {dist} {direction} {coul}"


def construire_message(decision: str, zone: str, message_score: str, langue: str = "francais") -> str:
    table = DECISION_PAR_LANGUE.get(langue, DECISION_PAR_LANGUE["francais"])
    mot = table.get(decision, decision)
    prefixe = "PECHE-SAT CI"
    if langue == "fante":
        prefixe = "PECHE-SAT CI [FANTE a valider]"
    sms = f"{prefixe} - {zone}: {mot}. {message_score}"
    if len(sms) > SEGMENT_MAX:
        sms = sms[: SEGMENT_MAX - 1] + "…"
    return sms


def normaliser_telephone(telephone: str) -> str:
    """Africa's Talking exige un format E.164 strict (+2250586971163), sans espaces
    ni tirets. Les pecheurs saisissent souvent leur numero au format local ivoirien
    (0X XX XX XX XX) : on le convertit en +225XXXXXXXXXX."""
    nettoye = re.sub(r"[^\d+]", "", telephone)
    if nettoye.startswith("00"):
        nettoye = "+" + nettoye[2:]
    elif nettoye.startswith("+"):
        pass
    elif nettoye.startswith("0"):
        nettoye = "+225" + nettoye[1:]
    else:
        nettoye = "+225" + nettoye
    return nettoye


def _envoyer_via_http_client(telephone: str, texte: str) -> dict:
    """Appelle l'API Africa's Talking directement en http.client plutot que via le
    SDK officiel (base sur requests/urllib3). Sur ce poste, requests echoue
    systematiquement avec SSLError WRONG_VERSION_NUMBER face a ce host alors qu'une
    connexion TLS brute (ssl.create_default_context) reussit a tous les coups :
    ca isole le probleme a la pile de connexion urllib3, pas au reseau ni a l'API AT."""
    champs = {
        "username": AT_USERNAME,
        "to": telephone,
        "message": texte,
        "bulkSMSMode": 1,
    }
    # Le sandbox AT rejette tout sender ID personnalise (InvalidSenderId) : c'est une
    # fonctionnalite premium qui doit etre approuvee sur un compte production.
    if AT_USERNAME != "sandbox" and AT_SENDER_ID:
        champs["from"] = AT_SENDER_ID
    corps = urllib.parse.urlencode(champs)
    headers = {
        "Accept": "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
        "apiKey": AT_API_KEY,
    }
    conn = http.client.HTTPSConnection(AT_HOST, 443, timeout=15, context=ssl.create_default_context())
    try:
        conn.request("POST", "/version1/messaging", body=corps, headers=headers)
        reponse = conn.getresponse()
        statut = reponse.status
        brut = reponse.read().decode(errors="replace")
    finally:
        conn.close()

    # AT ne repond pas toujours en JSON : une cle refusee ou un compte suspendu
    # renvoie une page HTML. json.loads echouait alors sur "Expecting value:
    # line 1 column 1", un message qui ne dit ni le code HTTP ni la raison. On
    # remonte les deux, sinon le diagnostic est impossible depuis le navigateur.
    try:
        return json.loads(brut)
    except json.JSONDecodeError:
        extrait = " ".join(brut.split())[:200] or "(reponse vide)"
        raise RuntimeError(f"reponse non-JSON d'Africa's Talking (HTTP {statut}) : {extrait}") from None


def envoyer_alerte(telephone: str, texte: str) -> dict:
    """Envoie le SMS via Africa's Talking Sandbox.
    En sandbox, l'envoi echoue si le numero n'est pas enregistre dans le simulateur AT :
    on catch cette erreur et on renvoie un statut 'simulation' plutot qu'un 500."""
    telephone = normaliser_telephone(telephone)
    try:
        donnees = _envoyer_via_http_client(telephone, texte)
        recipients = donnees.get("SMSMessageData", {}).get("Recipients", [])
        if recipients and recipients[0].get("status") == "Success":
            return {
                "statut": "envoye",
                "destinataire": telephone,
                "message": texte,
                "detail": "SMS envoye via Africa's Talking Sandbox.",
                "message_id": recipients[0].get("messageId"),
                "cout": recipients[0].get("cost"),
            }
        detail = recipients[0].get("status") if recipients else donnees
        return {
            "statut": "simulation",
            "destinataire": telephone,
            "message": texte,
            "detail": f"Numero non verifie dans le simulateur AT ({detail}). Simulation enregistree cote serveur.",
        }
    except Exception as exc:
        return {
            "statut": "simulation",
            "destinataire": telephone,
            "message": texte,
            "detail": f"Erreur Africa's Talking Sandbox : {exc}. Simulation enregistree cote serveur.",
        }


def envoyer_voix(telephone: str, texte: str) -> dict:
    """Alerte vocale (IVR) via Africa's Talking Voice.

    Pour un pecheur qui ne lit pas, le meme mot lu a voix haute. AT Voice
    demande un numero appelant provisionne (AT_VOICE_NUMBER) et une URL de
    callback qui sert le flux d'appel : rien de tout cela n'existe sur le
    compte bac a sable. Tant que ce n'est pas provisionne, l'endpoint prepare
    le message et renvoie un statut 'simulation' honnete, sans passer d'appel.
    """
    telephone = normaliser_telephone(telephone)
    if not AT_VOICE_NUMBER:
        return {
            "statut": "simulation",
            "canal": "voix",
            "destinataire": telephone,
            "message": texte,
            "detail": (
                "IVR non provisionne (AT_VOICE_NUMBER absent, compte bac a sable). "
                "Message vocal prepare, aucun appel passe."
            ),
        }
    try:
        corps = urllib.parse.urlencode(
            {"username": AT_USERNAME, "from": AT_VOICE_NUMBER, "to": telephone}
        )
        headers = {
            "Accept": "application/json",
            "Content-Type": "application/x-www-form-urlencoded",
            "apiKey": AT_API_KEY,
        }
        conn = http.client.HTTPSConnection(
            "voice.africastalking.com", 443, timeout=15, context=ssl.create_default_context()
        )
        try:
            conn.request("POST", "/call", body=corps, headers=headers)
            brut = conn.getresponse().read().decode(errors="replace")
        finally:
            conn.close()
        return {
            "statut": "envoye",
            "canal": "voix",
            "destinataire": telephone,
            "message": texte,
            "detail": f"Appel place via Africa's Talking Voice : {brut[:180]}",
        }
    except Exception as exc:  # noqa: BLE001
        return {
            "statut": "simulation",
            "canal": "voix",
            "destinataire": telephone,
            "message": texte,
            "detail": f"Erreur Africa's Talking Voice : {exc}. Appel non passe.",
        }
