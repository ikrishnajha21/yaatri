# YaaTri — Winter AI Travel Planner

> **Atharva University Hackathon · PS 02: Elves' Vacation**
>
> A festive winter travel planner combining a cinematic 3D carousel experience with an AI-powered multi-destination itinerary generator, live OpenStreetMap routing, Open-Meteo weather forecasts, INR budgeting with live FX conversion, group expense splitting, and printable PDF travel guides.

## Live Demo

- **Deployed App:** [https://atharva-university-yaatri.ai.studio/](https://atharva-university-yaatri.ai.studio/)

---

## Screenshots

### 1. Cinematic 3D Winter Carousel Hero
Interactive Three.js Midnight Lanterns winter carousel with falling snow, festive garlands, smooth scroll-driven staging, and a glowing intro transition.

![3D Winter Carousel Hero](docs/screenshots/01-hero-carousel.png)

### 2. Plan Your Winter Journey (AI Trip Generator)
Build multi-destination routes (up to 6 cities), pick travel dates, traveler count, INR budget cap, season presets, travel style, daily pace, dietary preferences, and personalized interests.

![Plan Your Winter Journey](docs/screenshots/02-plan-trip.png)

### 3. Day-Wise Itinerary Grid & Opening-Hours Checks
Interactive schedule available in both **Day Grid** and **List View** with travel time estimates, inline activity editing, reordering, group voting, ambient snow toggle, opening-hour conflict alerts, and **AI Replan**.

![Day-Wise Itinerary Grid](docs/screenshots/03-itinerary-grid.png)

### 4. Live Route Map & Nearby Services
Interactive **Leaflet + OpenStreetMap** map featuring live **OSRM** road/walking geometry, one-click nearest-neighbor + 2-opt route optimization, **Overpass API** nearby place lookup (hospitals, police, pharmacies, cafés, restaurants, ATMs), and regional emergency numbers.

![Live Route Map and Nearby Services](docs/screenshots/04-live-map-routes.png)

### 5. Budget Dashboard, FX Converter & Group Splitter
Tracks total cap vs. logged spend in INR (with live **Frankfurter** currency conversion), **Recharts** category bar chart, overrun warnings, expense ledger, minimum-transfer **Group Expense Splitter**, and **AI Budget Optimizer**.

![Budget Dashboard and Group Splitter](docs/screenshots/05-budget-splitter.png)

### 6. Compare Flights, Stays, Transport & Destinations
Side-by-side comparison tabs with illustrative **Sample price** benchmarks and estimated CO₂ footprints. Add any option directly to your budget ledger in one click.

![Compare Flights, Stays and Routes](docs/screenshots/06-compare-options.png)

### 7. Explore Curated Winter Guide
Filterable cards covering hidden gems, quieter lower-cost alternatives, seasonal restaurants, experiences, and sustainable travel picks — add any item directly to your itinerary or wishlist.

![Explore Curated Winter Guide](docs/screenshots/07-explore-guide.png)

### 8. Trip Companion — Weather, Alerts, Packing & Documents
Live **Open-Meteo** 7-day forecast, weather-aware activity suggestions, regional safety advisories, actionable **Trip Alerts**, auto-suggested packing additions, and document/booking checklists.

![Trip Companion Weather and Packing](docs/screenshots/08-trip-companion.png)

### 9. My Trip Drawer — Group, Share Links, Wishlist & PDF Export
Manage group travelers, generate persistent shareable links (`?trip=<id>`), promote wishlist stops into Day 1, and download a formatted **jsPDF** travel guide.

![My Trip Drawer](docs/screenshots/09-my-trip-drawer.png)

### 10. Editorial Footer & Quick Actions
Quick jump navigation, active journey export summary, ambient snow toggle, Winter Film preview, live data source attribution, and emergency helpline details.

![Footer](docs/screenshots/10-footer.png)

---

## Key Features

### Planning & AI Concierge
- **AI Trip Generator (`/api/ai/plan-trip`)** — Generates structured multi-day itineraries with coordinates, opening hours, INR cost estimates, packing lists, safety notes, and eco tips.
- **Trip-Aware YaaTri AI Chat Widget** — Floating concierge appearing after the hero intro. Can propose adding, removing, or rescheduling itinerary stops with explicit **Confirm / Cancel** approval before modifying trip state.
- **AI Replanner (`/api/ai/replan`)** — Adapts a day's itinerary on demand for rain, snow, fatigue, budget, or custom requests.
- **AI Budget Optimizer (`/api/ai/optimize-budget`)** — Suggests concrete category savings and trade-offs to meet a target INR cap.
- **Instant Sample Trip** — Pre-loaded *"Shimla & Manali — Lanterns & Snow"* 4-day Christmas-week itinerary works immediately even without configuring a Gemini API key.

### Itinerary, Maps & Routing
- **Multi-Destination Route Builder** — Add, remove, and reorder up to 6 cities.
- **Day Grid & List View** — Color-coded timeline with opening-hours validation warnings and consecutive travel-time estimates.
- **Live OpenStreetMap & OSRM Routes** — Real driving/walking route geometry with distance and duration.
- **Route Optimizer** — Reorders stops using nearest-neighbor + 2-opt to reduce travel distance.
- **Nearby & Emergency Lookup** — Live Overpass API search (3.5 km radius) for hospitals, police, pharmacies, cafés, restaurants, and ATMs, plus SOS numbers.

### Budgeting, Comparison & Exploration
- **Connected Cost Estimator & Recharts Dashboard** — Category caps vs. logged spending, per-traveler estimates, and overrun alerts.
- **Live Currency Conversion** — Powered by the Frankfurter API (defaults to INR, supports USD, EUR, GBP, JPY, CHF, SGD, AED, THB).
- **Group Expense Splitter** — Debt-simplified settlement transfers showing who owes whom with minimum transactions.
- **Side-by-Side Comparisons** — Flights, hotels, transport modes (with CO₂ estimates), and destination presets clearly labeled as *Sample price* benchmarks.
- **Curated Explore Guide** — Editorial winter cards with filter tabs (*Hidden Gems*, *Alternatives*, *Restaurants*, *Experiences*, *Sustainable*) linked to itinerary and wishlist state.

### Companion, Sharing & Export
- **Live Weather & Smart Suggestions** — Open-Meteo current conditions + 7-day forecast with precipitation/frost alerts and auto-added packing suggestions.
- **Packing List & Documents Checklist** — Interactive checklists with custom item creation and completion counters.
- **Persistent Local State** — Active trip and snow preference auto-save to `localStorage`.
- **Shareable Trip Links (`/api/trips/share`)** — Save a trip snapshot on the server and share a `?trip=<id>` link that loads the exact plan for collaborators.
- **PDF Travel Guide Export** — Generates and downloads a structured printable travel guide via `jsPDF`.
- **Ambient Winter Atmosphere** — Three.js 3D carousel hero, layered snow canvas, festive section dividers, reduced-motion support, and snow toggle.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 |
| **3D & Motion** | Three.js, GSAP (`ScrollTrigger`), Anime.js, Lenis |
| **Maps & Charts** | Leaflet, OpenStreetMap, OSRM, Overpass API, Recharts |
| **PDF & Icons** | jsPDF, Lucide React |
| **Backend** | Express 4, TypeScript (`tsx`), Zod validation, file-backed share store (`.data/shared-trips.json`) |
| **AI & Live Data** | Google GenAI SDK (`@google/genai` Interactions API), Open-Meteo Weather, Frankfurter FX |

---

## Getting Started (Local Setup)

### Prerequisites
- **Node.js** `>= 20` (recommended)
- **npm** (or compatible package manager)
- Optional: a **Gemini API key** for AI trip generation, chat, replanning, and budget optimization (all map, weather, FX, comparison, and sample trip features work without it).

### 1. Clone & Install Dependencies

```bash
git clone <your-repo-url>
cd <project-folder>
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

```env
# Required for server-side Gemini AI features (/api/ai/*)
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"

# Optional base URL for self-referential links
APP_URL="http://localhost:3000"

# Optional custom 3D hero assets (omit to use the built-in sculptural carousel)
# VITE_CAROUSEL_GLB_URL="/assets/models/carousel.glb"
# VITE_NIGHT_HDR_URL="/assets/env/night.hdr"
```

> **Note:** `GEMINI_API_KEY` is used exclusively on the Express backend (`server.ts`) and is never exposed to the browser.

### 3. Run in Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Production Build & Start

```bash
npm run build
npm start
```

### 5. Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Runs Express + Vite middleware dev server on port `3000` |
| `npm run build` | Builds the Vite frontend and bundles `server.ts` into `dist/server.js` |
| `npm start` | Starts the compiled production server (`node dist/server.js`) |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npm run clean` | Removes build artifacts (`dist`, `server.js`) |

---

## Backend API Reference

All external APIs and Gemini calls are proxied through `server.ts` with input validation (Zod) and in-memory TTL caching.

| Method & Endpoint | Purpose | Upstream Service |
| :--- | :--- | :--- |
| `GET /api/health` | Health check and whether `GEMINI_API_KEY` is configured | Internal |
| `GET /api/weather?lat&lon` | Current conditions & 7-day forecast (10 min cache) | Open-Meteo |
| `GET /api/currency?base=INR` | Live foreign exchange rates (1 hr cache) | Frankfurter API |
| `GET /api/route?coords&mode` | Road (`driving`) or walking (`foot`) route geometry (15 min cache) | OSRM |
| `GET /api/nearby?lat&lon&category&radius` | Nearby POIs (`hospital`, `police`, `pharmacy`, `atm`, `cafe`, `restaurant`) | Overpass API |
| `POST /api/ai/plan-trip` | Generate structured multi-day itinerary JSON | Gemini Interactions API |
| `POST /api/ai/chat` | Trip-aware assistant returning replies + confirmable actions | Gemini Interactions API |
| `POST /api/ai/replan` | Replan a day for weather, fatigue, or custom constraints | Gemini Interactions API |
| `POST /api/ai/optimize-budget` | Suggest INR savings to meet a target budget | Gemini Interactions API |
| `POST /api/trips/share` | Persist a trip snapshot and return a share ID | `.data/shared-trips.json` |
| `GET /api/trips/:id` | Load a shared trip snapshot by ID | `.data/shared-trips.json` |

---

## Project Structure

```text
├── docs/screenshots/          # README screenshots captured from the live app
├── public/assets/             # Static media assets
├── server.ts                  # Express server, API proxies, Gemini routes, share store
├── src/
│   ├── App.tsx                # Root state manager, localStorage sync, scroll animations
│   ├── components/            # Section & UI components
│   │   ├── HeroSection.tsx
│   │   ├── HeroCarouselScene.tsx
│   │   ├── PlanTripSection.tsx
│   │   ├── ItinerarySection.tsx
│   │   ├── TripMapSection.tsx
│   │   ├── BudgetSection.tsx
│   │   ├── CompareSection.tsx
│   │   ├── ExploreSection.tsx
│   │   ├── TripCompanionSection.tsx
│   │   ├── MyTripDrawer.tsx
│   │   ├── YaaTriChatWidget.tsx
│   │   └── CampusFooter.tsx
│   ├── data/sampleTrip.ts     # Curated Shimla & Manali winter sample trip & Explore items
│   ├── styles/                # Design tokens and global Tailwind styles
│   ├── three/                 # Three.js carousel geometry, lighting, timeline & shaders
│   ├── types/trip.ts          # Shared TypeScript interfaces
│   └── utils/                 # Pure helpers (routing, budget splitting, weather, PDF guide)
├── .env.example               # Environment variable template
└── package.json
```

---

## Data Honesty & Safety Notes

- **Live APIs:** Weather forecasts (**Open-Meteo**), exchange rates (**Frankfurter**), map tiles (**OpenStreetMap**), routing (**OSRM**), and nearby POIs (**Overpass**) are fetched live.
- **Sample Pricing:** Flight, hotel, and transport comparison fares are illustrative benchmarks clearly labeled **Sample price**.
- **Emergency Numbers (India):** National `112` · Police `100` · Medical `108`.

---

*Built for Atharva University Hackathon — PS 02: Elves' Vacation (YaaTri).*
