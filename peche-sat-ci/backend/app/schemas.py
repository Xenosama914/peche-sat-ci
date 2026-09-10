from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class PecheurCreate(BaseModel):
    nom: str
    telephone: str
    type_pirogue: str | None = None
    zone_rattachement: str | None = None


class PecheurOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nom: str
    telephone: str
    type_pirogue: str | None
    zone_rattachement: str | None
    statut: str
    date_inscription: datetime


class ScoreOut(BaseModel):
    zone: str
    latitude: float
    longitude: float
    score: int
    decision: str
    couleur: str
    chlorophylle_mg_m3: float | None
    sst_celsius: float | None
    vent_m_s: float | None
    # Fusion multi-source : bathymetrie et front thermique, plus l'etat de la
    # couche optique (Chl-a), la seule masquee par les nuages.
    profondeur_m: int | None = None
    gradient_sst: float | None = None
    sur_plateau: str | None = None
    front_thermique: str | None = None
    couche_optique: bool = True
    # Pour le SMS code : distance (km) et cap cardinal depuis la cote la plus proche.
    distance_cote_km: int | None = None
    direction_cote: str | None = None
    motif: str | None = None
    # Le SMS clair reellement envoye au pecheur (apercu, langue francaise).
    sms_simple: str | None = None
    donnees_du: str | None
    sst_du: str | None = None
    message: str


class AlerteSMSIn(BaseModel):
    pecheur_id: int
    zone: str
    latitude: float
    longitude: float


class AlerteSMSOut(BaseModel):
    statut: str
    destinataire: str
    message: str
    detail: str
    message_id: str | None = None
    cout: str | None = None


class AlerteVoixIn(BaseModel):
    pecheur_id: int
    zone: str
    latitude: float
    longitude: float


class AlerteVoixOut(BaseModel):
    statut: str
    canal: str
    destinataire: str
    message: str
    detail: str


class SMSEntrantOut(BaseModel):
    """Ce que le webhook renvoie a Africa's Talking apres traitement d'un retour."""

    recu: bool
    pecheur: str | None = None
    zone: str | None = None
    reponse: str | None = None
    detail: str


class ParametresOut(BaseModel):
    langue_sms: str
    canal: str
    format_sms: str


class ParametresIn(BaseModel):
    langue_sms: str = Field(pattern="^(francais|nouchi|fante)$")
    canal: str = Field(pattern="^(sms|voix)$")
    format_sms: str = Field(pattern="^(complet|code)$")


class RetoursInbound(BaseModel):
    beaucoup: int
    moyen: int
    rien: int
    total: int


class ApercuZone(BaseModel):
    cle: str
    libelle: str
    region: str
    type: str  # maritime | lagune
    latitude: float
    longitude: float
    cote_latitude: float
    cote_longitude: float
    score: int | None = None
    decision: str | None = None
    couleur: str | None = None
    motif: str | None = None
    sms_simple: str | None = None
    calcule_le: datetime | None = None
    ancienne: bool = False


class ApercuZones(BaseModel):
    zones: list[ApercuZone]
    calcule_le: datetime | None = None
    rafraichissement: bool = False


class ConfianceZone(BaseModel):
    cle: str
    libelle: str
    latitude: float
    longitude: float
    indice_confiance: int  # 0-100, part de retours "beaucoup" ponderee par la recence
    retours: int


class ConnexionIn(BaseModel):
    email: str
    mot_de_passe: str


class DemandeInscriptionIn(BaseModel):
    """Ce que la vitrine envoie. Les longueurs sont bornées : ce point d'entrée est
    public, donc il ne doit jamais accepter n'importe quoi de n'importe qui."""

    cooperative: str = Field(min_length=2, max_length=120)
    nom_contact: str = Field(min_length=2, max_length=120)
    contact: str = Field(min_length=4, max_length=160)
    zone: str | None = Field(default=None, max_length=120)
    nombre_pecheurs: str | None = Field(default=None, max_length=20)


class DemandeInscriptionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    cooperative: str
    nom_contact: str
    contact: str
    zone: str | None
    nombre_pecheurs: str | None
    statut: str
    source: str
    date_creation: datetime


class TokenOut(BaseModel):
    jeton: str
    cooperative: str


class AlerteJournalOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    pecheur_id: int
    pecheur_nom: str
    zone: str | None
    decision: str | None
    score: int | None
    statut_sms: str | None
    date_envoi: datetime


class RepartitionDecision(BaseModel):
    decision: str
    total: int


class AlertesParJour(BaseModel):
    jour: str
    partez: int
    attendez: int
    evitez: int


class TableauBordCooperativeOut(BaseModel):
    cooperative: str
    pecheurs_actifs: int
    alertes_30j: int
    sms_reellement_envoyes_30j: int
    taux_evitez_pct: float
    retours_inbound_30j: RetoursInbound
    repartition_decisions: list[RepartitionDecision]
    alertes_par_jour_14j: list[AlertesParJour]
    dernieres_alertes: list[AlerteJournalOut]
