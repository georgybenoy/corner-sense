# CORNER SENSE

> **See the turn before you make it.**

A browser-based 3D vehicle spatial-awareness and driving geometry simulator built for **Larpathon 2026**. Turn the real-life challenge of judging corners—especially in larger vehicles—into an interactive, measurable learning experience.

**Live Production:** https://corner-sense.vercel.app/  
**Repository:** https://github.com/georgybenoy/corner-sense

## Key Features

- **Real Kinematic Bicycle Physics (`src/engine/physics.ts`)** — Rear-axle-driven steering model with speed-dependent steering taper, self-centering return, reverse gear, handbrake, and exact derived wheel/axle/corner geometry. Rear-wheel off-tracking and front-end overhang swing emerge naturally from vehicle dimensions.
- **3 Selectable Vehicles (`src/config/vehicles.ts`)**
  - **Compact Sedan** (`4.5 m` L · `2.70 m` WB · `0.85 m` front overhang)
  - **Box Delivery Truck** (`8.6 m` L · `5.10 m` WB · `1.35 m` front overhang · `2.15 m` rear overhang)
  - **Urban Transit Bus** (`11.2 m` L · `6.00 m` WB · `2.55 m` front overhang · `2.65 m` rear overhang)
- **7 Playable Challenges (`src/config/levels.ts`)**
  - **L1 — The First Turn**: Wide 90° right corner introducing turning radius and smooth entry.
  - **L2 — The Tight Street**: Narrow 90° left turn highlighting rear-wheel off-tracking past bollards and parked cars.
  - **L3 — The Blind Corner**: Obstructed intersection with sightline-blocking building, outer hazard cones, and exit recovery.
  - **L4 — The Loading Dock**: Reverse bay manoeuvre into Bay 01 using a dedicated forward spotter camera, warehouse roll-up doors, cargo crates, and safety bollards.
  - **L5 — The S-Bend**: Consecutive right-then-left chicane testing steering transitions and shifting off-tracking.
  - **L6 — The Urban Junction**: Constrained 4-way intersection with barriers, crosswalks, road signs, and parked exit cars.
  - **L7 — The Parking Challenge**: Brushed concrete parking deck with yellow/black hazard pillars and a tight east bay stall.
- **Oriented Bounding Box Collisions (`src/engine/collision.ts`)** — SAT polygon-vs-box and polygon-vs-circle detection, curb arcs, physical MTV pushback, contact deduplication, and world-aligned finish bays with live alignment prompts.
- **Signature Feature: TURN TRACE (`src/components/scene/TurnTrace3D.tsx`)** — Live and post-run visualization of the swept vehicle envelope, amber front-wheel paths, cyan rear-wheel paths, white center path, emerald safe path, start/end route markers, red collision pins, minimum clearance connectors, layer toggles, and timeline replay with ghost vehicle.
- **Server-Side AI Coach & Deterministic Debrief (`api/coach.ts`)** — Self-contained Vercel ESM serverless endpoint calling Gemini `2.5-flash` with strict JSON validation (`levels 1–7`), 7-second timeout, and deterministic telemetry-grounded fallback. `GEMINI_API_KEY` is never exposed to the browser.

## Controls

| Key | Action |
| --- | --- |
| `W` / `↑` | Accelerate |
| `S` / `↓` | Brake / Reverse |
| `A` / `←` | Steer Left |
| `D` / `→` | Steer Right |
| `Space` | Handbrake |
| `C` | Cycle camera (`chase` / `far` / `high`) |
| `T` | Toggle live TURN TRACE lines |
| `R` | Restart challenge |
| `Esc` / `P` | Pause |

## Tech Stack

React 19 · Vite · TypeScript · Three.js · React Three Fiber · `@react-three/drei` · Zustand · Tailwind CSS v4 · Framer Motion · Lucide Icons · Gemini API · Vercel Serverless Functions

## Local Development

```bash
npm install
npm run dev
```

To enable live Gemini coaching, set `GEMINI_API_KEY` in a server-side `.env` file (see `.env.example`) or in Vercel Environment Variables. Never prefix it with `VITE_`.

## Build & Lint

```bash
npm run build
npm run lint
```
