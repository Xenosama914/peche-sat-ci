from sqlalchemy import Column, Float, ForeignKey, Integer, String, DateTime, func
from sqlalchemy.orm import relationship

from app.database import Base


class Cooperative(Base):
    __tablename__ = "cooperatives"

    id = Column(Integer, primary_key=True, index=True)
    nom = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    mot_de_passe_hash = Column(String, nullable=False)
    plan = Column(String, default="essai")
    statut_abonnement = Column(String, default="essai")
    date_creation = Column(DateTime(timezone=True), server_default=func.now())

    pecheurs = relationship("Pecheur", back_populates="cooperative")


class Pecheur(Base):
    __tablename__ = "pecheurs"

    id = Column(Integer, primary_key=True, index=True)
    nom = Column(String, nullable=False)
    telephone = Column(String, nullable=False)
    type_pirogue = Column(String)
    zone_rattachement = Column(String)
    statut = Column(String, default="actif")
    # Derniere zone pour laquelle CE pecheur a confirme "beaucoup de poisson"
    # par SMS entrant. Nullable, ajoutee par migration additive (voir main.py).
    zone_validee = Column(String, nullable=True)
    date_inscription = Column(DateTime(timezone=True), server_default=func.now())
    # Nullable : les pecheurs inscrits avant l'ajout du multi-tenant restent
    # rattaches a aucune cooperative jusqu'a affectation manuelle (migration additive).
    cooperative_id = Column(Integer, ForeignKey("cooperatives.id"), nullable=True)

    cooperative = relationship("Cooperative", back_populates="pecheurs")


class DemandeInscription(Base):
    """Une coopérative qui se manifeste depuis la vitrine.

    Volontairement séparée de la table `cooperatives` : une demande n'est pas un
    compte. Personne n'entre dans le service sans qu'un humain ait regardé.
    """

    __tablename__ = "demandes_inscription"

    id = Column(Integer, primary_key=True, index=True)
    cooperative = Column(String, nullable=False)
    nom_contact = Column(String, nullable=False)
    contact = Column(String, nullable=False)
    zone = Column(String)
    nombre_pecheurs = Column(String)
    statut = Column(String, default="nouvelle")  # nouvelle | traitee | refusee
    source = Column(String, default="vitrine")
    date_creation = Column(DateTime(timezone=True), server_default=func.now())


class CatchLog(Base):
    """Retour d'experience d'un pecheur, recu par SMS entrant.

    Le pecheur repond au message du matin par un chiffre :
      1 = beaucoup de poisson, 2 = moyen, 3 = rien.
    C'est la seule verite terrain que le service possede. Elle sert a calculer
    un indice de confiance par zone (pas un modele : une simple agregation des
    retours, ponderee par la recence).
    """

    __tablename__ = "catch_logs"

    id = Column(Integer, primary_key=True, index=True)
    pecheur_id = Column(Integer, ForeignKey("pecheurs.id"), nullable=False)
    zone = Column(String)
    # Valeur normalisee : "beaucoup" | "moyen" | "rien". Le chiffre brut recu
    # est conserve tel quel s'il ne correspond a rien de connu.
    reponse = Column(String, nullable=False)
    date = Column(DateTime(timezone=True), server_default=func.now())


class ZoneScore(Base):
    """Derniere lecture de la mer connue pour un port, mise a jour par l'envoi
    matinal et par le rafraichissement a la demande.

    Sert a peindre la carte d'accueil (zones vertes = propices) sans relancer
    Earth Engine a chaque visite : lent et sous quota.
    """

    __tablename__ = "zone_scores"

    cle = Column(String, primary_key=True)
    libelle = Column(String)
    score = Column(Integer)
    decision = Column(String)
    couleur = Column(String)
    motif = Column(String)
    chlorophylle_mg_m3 = Column(Float, nullable=True)
    sst_celsius = Column(Float, nullable=True)
    vent_m_s = Column(Float, nullable=True)
    profondeur_m = Column(Integer, nullable=True)
    sms_simple = Column(String)
    calcule_le = Column(DateTime(timezone=True), server_default=func.now())


class Parametre(Base):
    """Reglages modifiables depuis l'interface, stockes en cle/valeur.

    Deux cles aujourd'hui : `langue_sms` (francais | nouchi | fante) et
    `canal` (sms | voix). L'envoi matinal les lit avant de partir.
    """

    __tablename__ = "parametres"

    cle = Column(String, primary_key=True)
    valeur = Column(String, nullable=False)


class Alerte(Base):
    __tablename__ = "alertes"

    id = Column(Integer, primary_key=True, index=True)
    pecheur_id = Column(Integer, ForeignKey("pecheurs.id"), nullable=False)
    cooperative_id = Column(Integer, ForeignKey("cooperatives.id"), nullable=True)
    zone = Column(String)
    latitude = Column(Float)
    longitude = Column(Float)
    decision = Column(String)
    score = Column(Integer)
    chlorophylle_mg_m3 = Column(Float, nullable=True)
    sst_celsius = Column(Float, nullable=True)
    vent_m_s = Column(Float, nullable=True)
    statut_sms = Column(String)
    message = Column(String)
    date_envoi = Column(DateTime(timezone=True), server_default=func.now())
