<div align="center">

<img src="public/favicon.svg" alt="CORNER SENSE logo" width="84" height="84" />

# CORNER SENSE

**See the turn before you make it.**

A browser-based 3D driving geometry and spatial-awareness simulator built for **Larpathon 2026**.  
Experience rear-wheel off-tracking, front-end overhang swing, Indian left-side lane discipline, and dynamic traffic across a **15-level, 5-chapter campaign** — with **TURN TRACE** replay and an AI-powered run debrief.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-corner--sense.vercel.app-0ea5e9?style=for-the-badge&logo=vercel&logoColor=white)](https://corner-sense.vercel.app/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-georgybenoy%2Fcorner--sense-181717?style=for-the-badge&logo=github)](https://github.com/georgybenoy/corner-sense)
[![Larpathon 2026](https://img.shields.io/badge/Event-Larpathon%202026-f59e0b?style=for-the-badge)](https://corner-sense.vercel.app/)

![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-R3F-000000?style=flat-square&logo=three.js&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Gemini API](https://img.shields.io/badge/Gemini-2.5%20Flash-4285F4?style=flat-square&logo=google&logoColor=white)

<br />

<img src="docs/screenshots/menu-hero.png" alt="CORNER SENSE main menu and 3D corner scene" width="100%" />

</div>

---

## Why CORNER SENSE?

Most drivers learn corner judgment by trial and error — especially when switching from a compact car to a box truck or transit bus. It is hard to *see* how far the inner rear wheel cuts across a corner (**rear off-tracking**) or how wide the nose sweeps outside the arc (**front-end swing**).

**CORNER SENSE** turns that real-life driving geometry into an interactive 3D simulator powered by deterministic rear-axle bicycle physics, oriented bounding-box collisions, road-relative lane tracking, and a signature post-run trajectory analyzer.

---

## Gameplay Gallery

| Vehicle Showcase & Geometry Guides | 15-Level / 5-Chapter Campaign |
| :---: | :---: |
| <img src="docs/screenshots/vehicle-bus.png" alt="Urban Transit Bus showcase with overhang and wheelbase guides" width="100%" /> | <img src="docs/screenshots/campaign-select.png" alt="5-chapter campaign level select with mini-map previews" width="100%" /> |
| *Compare wheelbase, front overhang, and rear overhang in real scale.* | *Progressive routes across 5 chapters with mini-map schematics.* |

| Reverse Loading Dock (Spotter Camera) | Traffic & Left-Side Lane Discipline |
| :---: | :---: |
| <img src="docs/screenshots/loading-dock-reverse.png" alt="L4 Loading Dock reverse manoeuvre with forward spotter camera" width="100%" /> | <img src="docs/screenshots/final-drive-traffic.png" alt="L15 The Final Drive with oncoming traffic and checkpoints" width="100%" /> |
| *Dedicated spotter camera for reversing the Box Delivery Truck into Bay 01.* | *Indian left-side road rules, dynamic AI traffic, and checkpoint tracking.* |

| Signature Feature: TURN TRACE (Full L15 Overhead) | AI Driving Coach / Structured Debrief |
| :---: | :---: |
| <img src="docs/screenshots/turn-trace-l15.png" alt="L15 full 6-segment overhead TURN TRACE view" width="100%" /> | <img src="docs/screenshots/coach-debrief.png" alt="Structured run debrief showing off-tracking, swing, and clearances" width="100%" /> |
| *Inspect every segment, clearance marker, swept envelope, and collision pin.* | *Telemetry-grounded feedback via Gemini 2.5 Flash or deterministic local fallback.* |

---

## Key Features

- **Real Kinematic Bicycle Physics** (`src/engine/physics.ts`) — Rear-axle-driven steering model with speed-dependent steering taper, self-centering return, braking, reverse gear, and handbrake. Rear off-tracking and front-end swing emerge directly from each vehicle's physical dimensions.
- **Oriented Bounding-Box Collisions** (`src/engine/collision.ts`) — Separating Axis Theorem (SAT) polygon-vs-box and polygon-vs-circle collision detection, curb arc colliders, physical MTV pushback, contact deduplication, and exact front/rear clearance tracking.
- **Indian Left-Side Lane Discipline** (`src/engine/lanes.ts`) — Evaluates vehicle footprint position relative to the actual road centerline (straight and curved corridors), with cornering grace for long vehicles and debounced violation tracking.
- **Deterministic AI Traffic** (`src/engine/traffic.ts`) — Hatchbacks, sedans, vans, and buses follow road geometry and assigned lanes with safe following distances, obstacle yielding, and zero overlap.
- **Signature Feature: TURN TRACE** (`src/components/scene/TurnTrace3D.tsx`) — Live GPU-buffered lines while driving, plus full post-run overhead/chase replay with a timeline scrubber, 7 toggleable layers, and a collapsible `Stats & layers` drawer.
- **Server-Side AI Driving Coach** (`api/coach.ts`) — Self-contained Vercel ESM endpoint calling Gemini `2.5-flash` with strict JSON validation, 7-second timeout, and deterministic offline fallback (`source: "local"`). The API key stays strictly server-side.

---

## Vehicles

Every vehicle's length, width, wheelbase, overhangs, steering angle, speed, and braking directly drive both the 3D model and the physics/collision geometry (`src/config/vehicles.ts`).

| Vehicle | Length | Width | Wheelbase | Front / Rear Overhang | Max Steer | Min Rear Radius | Outer Sweep | Max Off-Track | Top Speed |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Compact Sedan** | `4.50 m` | `1.84 m` | `2.70 m` | `0.85 m` / `0.95 m` | `37°` | `3.6 m` | `5.7 m` | `90 cm` | `54 km/h` |
| **Box Delivery Truck** | `8.60 m` | `2.45 m` | `5.10 m` | `1.35 m` / `2.15 m` | `41°` | `5.9 m` | `9.6 m` | `191 cm` | `44 km/h` |
| **Urban Transit Bus** | `11.20 m` | `2.55 m` | `6.00 m` | `2.55 m` / `2.65 m` | `43°` | `6.4 m` | `11.5 m` | `236 cm` | `40 km/h` |

*Theoretical steady-state values derived from `R_rear = L / tan(δ_max)` and `Off-Track = sqrt(R_rear² + L²) - R_rear`.*

---

## 15-Level, 5-Chapter Campaign

The campaign scales from tight single-corner lessons (`L1–L7`, handcrafted in `src/config/levels.ts`) to longer multi-segment corridors with traffic and checkpoints (`L8–L15`, generated via `src/config/routeBuilder.ts` and `src/config/campaignLevels.ts`).

| Ch | Level | Name | Focus | Mode / Features | Measured Route |
| :-: | :-: | :--- | :--- | :--- | :---: |
| **1** | **L1** | The First Turn | Turning radius & smooth steering entry | Wide 90° right corner | `55 m` |
| **1** | **L2** | The Tight Street | Rear-wheel off-tracking & delayed turn-in | Narrow 90° left corner, bollards | `57 m` |
| **1** | **L3** | The Blind Corner | Front-end swing & clearance judgment | Sightline-blocking building & cones | `59 m` |
| **2** | **L4** | The Loading Dock | Reverse steering & rear-axle alignment | Reverse bay + forward spotter camera | `16 m` |
| **2** | **L5** | The S-Bend | Steering transitions & shifting off-tracking | Consecutive right-then-left chicane | `73 m` |
| **2** | **L6** | The Urban Junction | Intersection positioning & curb clearance | 4-way junction, crosswalks, parked cars | `56 m` |
| **3** | **L7** | The Parking Challenge | Pillar clearance & low-speed alignment | Concrete parking deck & hazard pillars | `41 m` |
| **3** | **L8** | The Busy Boulevard | Sustained lane discipline & following gaps | Long avenue, lead & oncoming traffic | `217 m` |
| **3** | **L9** | The Narrow Passage | Passing parked vehicles & tight gaps | Constrained two-way corridor | `211 m` |
| **4** | **L10** | The Highway Exit | Approach positioning & speed control | Multi-segment exit route + traffic | `283 m` |
| **4** | **L11** | The Market District | Urban junctions & parked-vehicle weaving | Dense street props & mixed traffic | `275 m` |
| **4** | **L12** | The Industrial Route | Heavy-vehicle swept path across yards | Concrete freight yard, barriers & bus traffic | `308 m` |
| **5** | **L13** | The Hill Road | Switchback transitions & speed discipline | 5 alternating switchbacks *(planar 2D)* | `350 m` |
| **5** | **L14** | The City Circuit | Endurance lane discipline & corner rhythm | Connected city loop with checkpoints | `414 m` |
| **5** | **L15** | The Final Drive | Full campaign exam: geometry, lanes & traffic | 6-segment exam, 5 checkpoints, traffic | `508 m` |

---

## Understanding TURN TRACE

Press **`T`** while driving to toggle live trajectory lines, or click **`Trace`** anytime to enter the interactive replay inspector:

| Color / Marker | Meaning |
| :--- | :--- |
| 🟠 **Amber lines** | Front-wheel trajectories (reveals outer front-end swing) |
| 🔵 **Cyan lines** | Rear-wheel trajectories (reveals inner off-tracking cut-in) |
| ⚪ **White line** | Vehicle center path |
| 🟢 **Emerald dashed line** | Reference safe driving path |
| 🟦 **Translucent envelope** | Full swept area occupied by the vehicle body |
| 🔴 **Red pins** | Exact collision / curb impact coordinates |
| 🟡 **F / R badges** | Minimum front and rear obstacle clearance in centimeters |

Inside `TURN TRACE`, open **`Stats & layers`** to toggle any of the 7 visual layers or switch between **Overhead Orbit** and **Chase Replay View**, scrub the timeline, and launch **`Debrief`**.

---

## Controls

| Key | Action |
| :---: | :--- |
| `W` / `↑` | Accelerate |
| `S` / `↓` | Brake / Reverse |
| `A` / `←` | Steer Left |
| `D` / `→` | Steer Right |
| `Space` | Handbrake |
| `C` | Cycle camera (`chase` / `far` / `high`) |
| `T` | Toggle live **TURN TRACE** lines |
| `R` | Restart current level |
| `Esc` / `P` | Pause / Resume |

*Browser scrolling is automatically disabled for arrow keys and Space while driving. Designed primarily for desktop keyboard play.*

---

## AI Driving Coach & API

After any completed or partial run, clicking **`Debrief`** sends the actual recorded telemetry (`level`, `vehicle`, `metrics`) to **`POST /api/coach`**:

- **With `GEMINI_API_KEY` set:** Calls Google Gemini `2.5-flash` server-side and returns validated structured coaching JSON (attempt summary, main issue, vehicle geometry explanation, next-run improvement, recommended challenge).
- **Without `GEMINI_API_KEY` (or on timeout/error):** Returns a deterministic, telemetry-grounded local analysis (`source: "local"`) so debriefing always works reliably.
- **Security:** `GEMINI_API_KEY` is never bundled into the client. The endpoint rejects invalid payloads (`400`), non-POST requests (`405`), and sends `Cache-Control: no-store`.

---

## Project Structure

```text
├── api/
│   └── coach.ts                 # Self-contained Vercel serverless AI Coach endpoint
├── docs/screenshots/            # Gameplay & UI screenshots for this README
├── public/
│   └── favicon.svg              # Custom vector app icon
├── src/
│   ├── components/
│   │   ├── scene/               # GameCanvas, LevelScene, VehicleModel, TrafficVehicles, TurnTrace3D
│   │   └── ui/                  # Menus, LevelSelect, DrivingHUD, TurnTracePanel, CoachModal
│   ├── config/
│   │   ├── vehicles.ts          # Shared vehicle dimensions, steering & physics specs
│   │   ├── levels.ts            # Handcrafted levels L1–L7 + campaign export
│   │   ├── campaignLevels.ts    # Chapters 1–5 + procedural levels L8–L15
│   │   ├── routeBuilder.ts      # Reusable multi-segment corridor & finish-bay builder
│   │   └── traffic.ts           # Per-level AI traffic definitions
│   ├── engine/
│   │   ├── physics.ts           # Rear-axle kinematic bicycle model
│   │   ├── collision.ts         # SAT OBB/circle collision & clearance solver
│   │   ├── lanes.ts             # Indian left-side lane discipline tracker
│   │   ├── traffic.ts           # Yield-aware deterministic traffic simulation
│   │   ├── trace.ts             # TURN TRACE metrics & scoring report builder
│   │   ├── math2d.ts            # 2D vector, polygon & angle utilities
│   │   └── audio.ts             # Procedural Web Audio engine & feedback cues
│   ├── store/useGameStore.ts    # Zustand global game/HUD/trace state
│   └── types/game.ts            # Shared TypeScript interfaces
├── vercel.json                  # Security headers & SPA rewrite rules
└── .env.example                 # Server-side GEMINI_API_KEY template
```

---

## Local Development

### Prerequisites
- **Node.js** 18+ (20+ recommended)
- **npm** 9+

### Run Locally

```bash
git clone https://github.com/georgybenoy/corner-sense.git
cd corner-sense
npm install
npm run dev
```

Open the local Vite URL printed in your terminal (default: `http://localhost:5173`).

### Optional: Enable Live Gemini Coaching

Copy `.env.example` to `.env` (or configure Environment Variables in Vercel):

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

> **Important:** Never prefix this key with `VITE_`. It must stay strictly server-side.  
> Note: Vite's standalone dev server serves the frontend only — use `vercel dev` or deploy to Vercel to execute `api/coach.ts` locally.

### Build & Lint

```bash
npm run lint     # Static analysis with oxlint
npm run build    # Type-check (tsc -b) + production bundle (vite build)
npm run preview  # Preview the built dist/ bundle locally
```

---

## Known Notes

- **Desktop-first controls:** Responsive layouts adapt down to mobile (`390×844`), though driving requires keyboard controls.
- **`L13 — The Hill Road`:** Uses a mountain-switchback layout on flat planar (`XZ`) tarmac without vertical slope or gravity physics.
- **`L7 × Urban Transit Bus`:** The `11.2 m` bus clears the east parapet wall cleanly when parked inside the west half of the finish stall (`center.x ≤ 14.0 m`).
- **Live Gemini key:** If `GEMINI_API_KEY` is not set in deployment environment variables, the coach automatically serves deterministic local geometry feedback.

---

<div align="center">

Built for **Larpathon 2026** · [Play Live on Vercel](https://corner-sense.vercel.app/) · [Source Code](https://github.com/georgybenoy/corner-sense)

</div>
