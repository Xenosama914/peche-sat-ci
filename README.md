# Pêche-Sat CI

**Pêche-Sat CI** turns public satellite oceanography into a single actionable decision sent by SMS or Voice IVR to artisanal fishing cooperatives across Côte d'Ivoire before dawn: **GO** (`PARTEZ`), **WAIT** (`ATTENDEZ`), or **AVOID** (`ÉVITEZ`).

---

## Overview

Artisanal fishers along the Ivorian coast often head offshore without knowing where productive waters lie or whether sudden surface winds make navigation unsafe. **Pêche-Sat CI** fuses four public Earth-observation layers via Google Earth Engine every morning at **03:30 UTC (Abidjan local time)** and delivers short, plain-language alerts to registered fishers across 13 coastal and lagoon landing ports.

### Architecture

This repository contains three coordinated services deployed via `render.yaml`:

| Service | Directory | Stack | Role |
|---|---|---|---|
| **Moteur (API)** | `peche-sat-ci/backend/` | FastAPI, Google Earth Engine, PostgreSQL (Neon), Africa's Talking | Computes ocean scores, dispatches SMS/Voice alerts, ingests fisher replies |
| **Tableau de bord (Console)** | `peche-sat-ci/frontend/` | React 19, Vite, Tailwind CSS v4, shadcn/ui, Leaflet, Recharts | Bilingual (`FR`/`EN`) coastal operations console with Light/Dark themes |
| **Vitrine (Public Site)** | `site/` | Static HTML/CSS/JS, scroll-scrubbed hero video | Public onboarding showcase and cooperative registration |

---

## Key Capabilities

### 1. Multi-Source Satellite Fusion (`backend/app/gee_service.py`)
Every coordinate or port reading combines four complementary layers:
- **Chlorophyll-a (`NASA MODIS-Aqua L3SMI`)**: estimates marine biological productivity (`0-46` points).
- **Thermal Front (`NOAA OISST` spatial SST gradient)**: highlights upwelling / forage-fish zones (`0-14` bonus points).
- **Bathymetry (`NOAA ETOPO1`)**: rewards depths within the artisanal pirogue continental shelf (`0-10` bonus points).
- **Surface Wind (`NOAA GFS0P25`)**: marine safety score (`0-30` points). Winds `>= 10 m/s` force an `AVOID` (`ÉVITEZ`) alert regardless of productivity.

When cloud cover hides optical chlorophyll (`couche_optique: false`), the score degrades gracefully using bathymetry and surface wind rather than failing silently.

### 2. Redesigned Operations Console (`peche-sat-ci/frontend/`)
- **Bilingual UI (`FR` / `EN`)**: instant header toggle translating all six views, map popups, decision badges, charts, forms, and native Web Speech voice playback (`fr-FR` / `en-US`).
- **Light & Dark Themes**: Coastal *Lagune* (light) and *Océan Profond* (dark) palettes with synchronized Leaflet base tiles (Esri Light Gray / CARTO DarkMatter).
- **Resilient Preview Fallback**: automatically switches to an offline 13-port Côte d'Ivoire simulation mode if the API engine is sleeping or unreachable, with one-click reconnection.
- **Six Integrated Views**:
  - **Overview (`#accueil`)**: KPI strip, port search grouped by region, favorable-only filter, interactive 13-port Leaflet map, offshore click-to-probe, and live SMS/audio preview.
  - **Departures (`#sorties`)**: 13-port comparison table with region filters, field-confidence index from SMS feedback, sequential multi-port probing, and detailed inspector panel.
  - **Weather (`#meteo`)**: live NOAA GFS surface wind reader, Beaufort force conversion, and marine safety threshold guide.
  - **Fleet (`#flotte`)**: fisher registration, searchable fleet directory, and manual **Text SMS** or **Voice IVR** alert dispatcher.
  - **Cooperative (`#cooperative`)**: JWT-authenticated analytics dashboard with 30-day KPIs, `1/2/3` inbound SMS catch reports, Recharts breakdowns, and alert history.
  - **Settings (`#reglages`)**: persistent SMS language (`Français`, `Nouchi`, `Fanté`), format (`Clear` / `Coded`), and delivery channel (`SMS` / `Voice IVR`) with live template preview.

### 3. Automated Morning Dispatch
A scheduled GitHub Actions workflow (`.github/workflows/envoi-matinal.yml`) runs daily at `03:30 UTC` to wake the backend and trigger `POST /api/cron/envoi-matinal`.

---

## Covered Landing Ports (West to East)

`Tabou` · `Grand-Béréby` · `San Pédro` · `Sassandra` · `Fresco` · `Grand-Lahou` · `Jacqueville` · `Dabou` · `Abidjan - Vridi / Treichville` · `Abidjan - Locodjro (PDA)` · `Grand-Bassam` · `Adiaké` · `Assinie-Mafia`

*(Lagoon ports are sampled offshore near their closest ocean pass so satellite ocean-color masks do not drop pixels.)*

---

## Local Development

### 1. Backend (FastAPI)

```powershell
cd peche-sat-ci/backend
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload
# Runs at http://127.0.0.1:8000
```

### 2. Frontend Console (React + Vite + Tailwind CSS v4)

```powershell
cd peche-sat-ci/frontend
npm install
npm run dev
# Runs at http://localhost:5173
```

Optional environment variable in `peche-sat-ci/frontend/.env`:

```env
VITE_API_URL=http://127.0.0.1:8000
```

If `VITE_API_URL` is omitted, the frontend targets `https://peche-sat-ci-moteur.onrender.com` and falls back smoothly to preview mode if offline.

### Production Build & Lint

```powershell
cd peche-sat-ci/frontend
npm run lint
npm run build
```

---

## Deployment

Render Blueprint configuration is defined in `render.yaml` for all three services (`peche-sat-ci-moteur`, `peche-sat-ci-tableau`, and `peche-sat-ci-vitrine`), connected to Neon PostgreSQL and GitHub Actions.
