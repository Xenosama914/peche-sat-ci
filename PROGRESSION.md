# Pêche-Sat CI — état du projet

_Dernière mise à jour : 11 septembre 2026._

Un service qui transforme trois mesures satellite publiques en **un mot envoyé
par SMS** au pêcheur avant qu'il sorte : `PARTEZ`, `ATTENDEZ` ou `ÉVITEZ`.
Cible : coopératives de pêche artisanale de Côte d'Ivoire. Financé en phase
pilote par l'État et des ONG.

---

## 1. En ligne (Render)

| Service | URL | Rôle |
|---|---|---|
| Moteur (API FastAPI) | https://peche-sat-ci-moteur.onrender.com | Calcule les scores, envoie les SMS |
| Tableau de bord (React) | https://peche-sat-ci-tableau.onrender.com | Espace de pilotage |
| Vitrine (HTML statique) | https://peche-sat-ci-vitrine.onrender.com | Site public |

- Dépôt : `https://github.com/Xenosama914/peche-sat-ci` — branche `main`.
- Render est branché en **Blueprint** sur `render.yaml` : **tout push sur `main`
  redéploie automatiquement** les 3 services.
- Base de données : **Neon** (PostgreSQL), hors Render. La même chaîne
  `DATABASE_URL` est utilisée en local et sur Render → écrire en local depuis
  `backend/.env` touche la base de production.
- Instances gratuites : le moteur s'endort après ~15 min sans trafic ; le
  premier appel met jusqu'à 1 min à le réveiller.
- **Envoi matinal** : GitHub Actions `.github/workflows/envoi-matinal.yml`,
  cron `30 3 * * *` → **03:30 heure d'Abidjan** (UTC+0). Réveille le moteur puis
  appelle `POST /api/cron/envoi-matinal`. Secrets GitHub à renseigner :
  `API_URL`, `CRON_SECRET`.

### Identifiants espace coopérative (démo)

| | |
|---|---|
| Email | `admin@coop-abidjan.ci` |
| Mot de passe | `coop-abidjan` |

Pré-remplis dans le formulaire de connexion — un clic sur « Se connecter »
suffit. Le mot de passe est stocké haché (bcrypt) dans la table `cooperatives` ;
pour le changer :

```powershell
cd peche-sat-ci\backend
.\venv\Scripts\python.exe -c "from app.database import SessionLocal; from app.models import Cooperative; from app.auth import hacher_mot_de_passe; db=SessionLocal(); c=db.query(Cooperative).filter(Cooperative.email=='admin@coop-abidjan.ci').first(); c.mot_de_passe_hash=hacher_mot_de_passe('NOUVEAU'); db.commit(); print('ok')"
```

---

## 2. Lancer en local

Deux terminaux (PowerShell) :

```powershell
# Terminal 1 — le moteur (lit backend\.env, déjà en place)
cd peche-sat-ci\backend
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload
#  -> http://127.0.0.1:8000

# Terminal 2 — le tableau de bord
cd peche-sat-ci\frontend
npm run dev
#  -> http://localhost:5173  (parle à localhost:8000 automatiquement en dev)
```

Construction de production du front : `npm ci && npm run build` (c'est ce que
Render lance). Sur Windows, arrêter le serveur dev avant `npm ci` (verrous de
fichiers natifs).

---

## 3. Le moteur (`peche-sat-ci/backend/app/`)

### Score fusionné — `gee_service.calculer_score(lat, lon, zone)`

Croise quatre couches via Google Earth Engine :

| Couche | Source | Rôle |
|---|---|---|
| Chlorophylle (Chl-a) | NASA MODIS-Aqua L3SMI | Eau productive = poisson probable (0-46) |
| Front thermique | gradient spatial de la SST (NOAA OISST) | Concentration de poisson fourrage (bonus 0-14) |
| Bathymétrie | NOAA ETOPO1 (bande `bedrock`) | Sur le plateau continental exploitable à la pirogue (bonus 0-10) |
| Vent de surface | NOAA GFS0P25 (analyse temps réel) | Sécurité mer (0-30) |

- Score total 0-100 → `PARTEZ` (≥66) / `ATTENDEZ` (35-65) / `ÉVITEZ` (<35).
- **Vent fort (≥10 m/s) → `ÉVITEZ` prioritaire**, quelle que soit la productivité.
- Bathymétrie et vent ne dépendent PAS du ciel : quand les nuages masquent la
  Chl-a (`couche_optique: false`), le score se dégrade au lieu de disparaître.
  Il ne devient `DONNEES INDISPONIBLES` que si Chl-a **et** bathymétrie manquent.
- Champs exposés : `score, decision, couleur, motif, chlorophylle_mg_m3,
  sst_celsius, vent_m_s, profondeur_m, gradient_sst, sur_plateau,
  front_thermique, couche_optique, distance_cote_km, direction_cote`.
- **Le badge carte reste « Fusion multi-source »** : aucune donnée radar/SAR
  n'est utilisée, « Radar + Optique » serait une capacité inexistante. Pour
  rendre ce label vrai il faudrait ajouter Sentinel-1 SAR à la fusion (~30
  lignes dans `gee_service.py`).

### Message SMS — `sms_service.py`

- **`construire_message(score, langue)`** — phrase courte, mots simples, sans
  chiffre ni jargon, un mot de couleur en tête (repère + lisible à voix haute) :
  - `PECHE-SAT VERT. {port}. Vous pouvez pecher. La mer est calme.`
  - `PECHE-SAT ORANGE. {port}. Attention aujourd'hui. Restez pres du bord.`
  - `PECHE-SAT ROUGE. {port}. Ne partez pas. La mer est dangereuse.`
  - `PECHE-SAT ROUGE. {port}. Restez au bord. Peu de poisson aujourd'hui.`
  - `PECHE-SAT GRIS. {port}. Pas d'info aujourd'hui. Redemandez demain.`
  - Sans accent (GSM-7, 1 segment). Motifs : `bon | moyen | vent | peu_poisson | indispo`.
- **`construire_message_code(...)`** — format frugal : `PECHE-SAT: 8 SO V`
  (8 km au sud-ouest, feu vert), < 30 caractères.
- Langues : `francais` (référence), `nouchi` (français parlé ivoirien, simple),
  `fante` (corps français tant qu'un locuteur n'a pas validé — mécanisme en
  place de bout en bout).
- **`envoyer_voix(...)`** — alerte vocale (IVR) via Africa's Talking Voice.
  Simulée tant que `AT_VOICE_NUMBER` n'est pas provisionné (compte bac à sable).

### Routers / endpoints

| Endpoint | Rôle |
|---|---|
| `GET /api/sante` | Santé |
| `GET /api/score?latitude&longitude&zone` | Score fusionné d'un point + `sms_simple` (aperçu) |
| `GET /api/cron/zones` | Les 13 ports (libellé, région, type, points côte + large) |
| `POST /api/cron/envoi-matinal` (`X-Cron-Secret`) | Envoi matinal ; alimente `zone_scores` |
| `GET /api/zones/apercu` | Les 13 ports + dernière lecture connue (rapide, sans satellite) |
| `POST /api/zones/rafraichir` | Relit les 13 ports **en tâche de fond** (répond tout de suite ; l'UI interroge `/apercu` jusqu'à `rafraichissement:false`). Délai par zone 55 s, délai total 8 min. |
| `POST /api/sms/alerte` | Envoi manuel d'un SMS à un pêcheur (respecte langue + format) |
| `POST /api/send-voice` | Alerte vocale (IVR) |
| `POST /api/inbound-sms` | Webhook Africa's Talking — réponses pêcheurs `1/2/3` → `catch_logs` ; `1` marque `pecheurs.zone_validee` |
| `GET /api/retours/confiance-zones` | Indice de confiance terrain par zone (agrégation pondérée des retours, **pas un modèle**) |
| `GET / PUT /api/parametres` | `langue_sms` (francais/nouchi/fante), `canal` (sms/voix), `format_sms` (complet/code) |
| `POST /api/auth/connexion` | Connexion coopérative → JWT |
| `GET /api/cooperative/tableau-de-bord` (Bearer) | KPIs + graphiques + retours inbound |
| `POST /api/inscription` | Demande d'inscription depuis la vitrine |
| `GET /api/inscription` (`X-Admin-Secret`) | Liste des demandes |
| `GET /api/pecheurs`, `POST /api/pecheurs` | Registre des pêcheurs |

### Webhook à déclarer chez Africa's Talking

Pour recevoir les vrais retours pêcheurs : **SMS → Callback URLs → Incoming
Messages** = `https://peche-sat-ci-moteur.onrender.com/api/inbound-sms`.

### Base de données

Tables créées automatiquement au démarrage (`Base.metadata.create_all`) :

| Table | Contenu |
|---|---|
| `cooperatives` | Comptes coopérative (email, hash, plan) |
| `pecheurs` | Registre. Colonne `zone_validee` ajoutée au boot (`ALTER TABLE ... IF NOT EXISTS`) |
| `demandes_inscription` | Demandes venues de la vitrine (table séparée : une demande n'est pas un compte) |
| `alertes` | Journal des SMS envoyés (par pêcheur) |
| `catch_logs` | Retours d'expérience `(id, pecheur_id, zone, reponse, date)` |
| `parametres` | Réglages clé/valeur (`langue_sms`, `canal`, `format_sms`) |
| `zone_scores` | Dernière lecture connue par port (alimente la carte d'accueil sans re-solliciter le satellite) |

### Les 13 ports — `zones.py`

D'ouest en est, chacun avec un point **côte** (débarcadère, pour le SMS) et un
point **large** (~10-15 km en mer, pour le satellite ; MODIS/OISST masquent la
terre et les lagunes) :

Tabou · Grand-Béréby · San Pédro · Sassandra · Fresco · Grand-Lahou ·
Jacqueville · Dabou\* · Abidjan-Vridi/Treichville · Abidjan-Locodjro (PDA)\* ·
Grand-Bassam · Adiaké\* · Assinie-Mafia

\* ports lagunaires : lecture faite en mer au large de la passe la plus proche
(marqués `type: "lagune"`, signalé dans la bulle de la carte). Coordonnées :
centre de localité / port principal d'après FAO / DAP + données publiques —
à affiner sur le quai exact au besoin.

---

## 4. Le tableau de bord (`peche-sat-ci/frontend/`)

React 19 + Vite + Tailwind v4 + shadcn/ui + Leaflet + Recharts. Six onglets :

| Onglet | Icône | Contenu |
|---|---|---|
| **Accueil** | Compass | Tuiles (pêcheurs actifs, zones propices, dernière sonde, envoi matinal 03:30). Carte : les 13 ports en pastilles colorées **dès l'arrivée** — en vert, les zones propices. Recherche d'un port (groupée par région), filtre « zones propices », bouton « Lire les zones ». Clic libre en mer = lecture fraîche complète + encart « SMS envoyé au pêcheur » + bouton Écouter. |
| **Sorties** | FishSimple | Tableau des 13 ports : sonde à la demande, colonne « Confiance terrain », panneau de détail par zone (lecture fusionnée, SMS clair + codé, jauge de confiance, Écouter). |
| **Météo** | Wind | Lecture du vent par zone. Section « à brancher » : prévisions 5 j / alertes tempête. |
| **Flotte** | UsersThree | Inscription d'un pêcheur (liste des zones venue du moteur). Liste des pêcheurs — **cliquer une ligne pour la choisir** (pastille cochée teal, fond teinté). « Prévenir un pêcheur maintenant » : sélecteur « Zone à lire » pré-rempli sur la zone du pêcheur → Envoyer l'alerte + Écouter. |
| **Coopérative** | ChartLineUp | Connexion (identifiants démo pré-remplis). Tableau de bord : KPIs, « Retours pêcheurs (SMS entrant) » 1/2/3, graphiques, dernières alertes. |
| **Réglages** | GearSix | Langue du SMS, format (clair / codé), canal (SMS / vocal IVR) — câblés sur `/api/parametres`. Seuils du moteur en lecture seule. |

### Lecture vocale — `BoutonEcoute`

Synthèse vocale native du navigateur (`speechSynthesis`, `fr-FR`), sans service
tiers ni coût — « comme un porte-voix sur la plage ». `lib/vocal.js` déplie le
SMS codé en phrase parlée. Présent sur : panneau de score (Accueil), envoi
manuel (Flotte), détail de zone (Sorties).

### Système visuel « Lagune »

Clair, coastal. Fond blanc cassé teinté aqua, surfaces blanches, texte encre de
mer. Accent de marque = **teal océan vif** (`#0891b2`) ; corail « lever de
jour » pour l'envoi matinal. Vert / ambre / rouge réservés aux trois décisions.
Tokens dans `src/index.css` (`:root`). Carte : fond clair Esri « Light Gray » +
calque de noms de lieux.

---

## 5. Historique des commits (cette phase)

```
dbc8316  Envoi manuel : choix du pêcheur réparé + zone au lieu du point d'accueil
00c19d0  Refonte visuelle claire « Lagune » + envoi matinal à 03:30
b0647c4  Carte d'accueil : 13 ports, zones vertes d'emblée, recherche de port
de82c1e  SMS pêcheur : phrase courte et simple au lieu du message technique
3438a29  SMS codé frugal + lecture vocale navigateur + panneau de détail zone
77cca7c  Fusion multi-source, voix, SMS entrant, réglages de canal
e84458e  Refonte de l'espace de pilotage + réparations du rendu
3578cf8  Rend visibles les erreurs que le CORS masquait   (base, avant cette phase)
```

---

## 6. À faire / connu

- [ ] **Voice SMS réel** : provisionner un numéro appelant Africa's Talking +
      URL de callback, renseigner `AT_VOICE_NUMBER`. Aujourd'hui simulé.
- [ ] **Fanté** : faire valider les formulations par un locuteur ; en attendant
      le corps du message reste en français.
- [ ] **Webhook inbound** : le déclarer dans le tableau de bord Africa's Talking
      (voir §3) pour recevoir les vrais retours pêcheurs.
- [ ] **`gradient_sst`** ressort souvent à 0.0 : OISST à ~27 km + échantillon
      ponctuel. Le détecteur de front s'allumera avec un voisinage plus large
      ou un produit SST plus fin. Se dégrade proprement en attendant.
- [ ] **Graphiques du tableau de bord coopérative** : s'affichent sans barres
      (alertes probablement sans champ `decision` ou hors fenêtre de 14 j).
      À vérifier côté `routers/cooperative.py`.
- [ ] **Coordonnées des ports** : centres de localité, à affiner sur le quai
      exact (Google Earth) pour un usage sérieux.
- [ ] **SMS réels** : Africa's Talking est en bac à sable — les messages partent
      vers le simulateur. Compte production approvisionné + expéditeur validé
      requis pour de vrais envois.
- [ ] Option : ajouter **Sentinel-1 SAR** à la fusion pour un badge
      « Radar + Optique » qui soit exact.
