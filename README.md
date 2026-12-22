# CORNER SENSE

> **See the turn before you make it.**

A browser-based 3D driving geometry simulator built for **Larpathon 2026** that turns the real-life challenge of judging corners—especially in larger vehicles—into an interactive, visually polished learning experience.

## Two-Sentence Devpost Explanation

**Corner Sense** is a 3D driving simulator built on a real rear-axle kinematic bicycle model that helps drivers see and feel how wheelbase, front overhang, and rear-wheel off-tracking shape every corner across a compact sedan, delivery truck, and transit bus. After each attempt, its signature **TURN TRACE** overhead replay overlays the exact swept vehicle envelope, front/rear wheel trajectories, collision points, and clearance margins alongside structured AI Driving Coach feedback powered by Google Gemini (with deterministic offline fallback).

## Key Features

- **Real Kinematic Bicycle Physics (`src/engine/physics.ts`)** — Rear-axle-driven steering model with speed-dependent steering response, reverse gear, handbrake, and exact world-space corner/wheel geometry. Rear-wheel off-tracking and front-end swing emerge naturally from the vehicle dimensions rather than faked animations.
- **3 Selectable Vehicles (`src/config/vehicles.ts`)**
  - **Compact Sedan** (`4.5 m` L, `2.70 m` WB, `0.85 m` front overhang)
  - **Box Delivery Truck** (`8.6 m` L, `5.10 m` WB, `1.35 m` front overhang, `2.15 m` rear overhang)
  - **Urban Transit Bus** (`11.2 m` L, `6.00 m` WB, `2.55 m` front overhang, `2.65 m` rear overhang)
- **3 Corner Challenges (`src/config/levels.ts`)**
  - **L1 — The First Turn**: Wide 90° right corner introducing turning radius and smooth steering entry.
  - **L2 — The Tight Street**: Narrow 90° left turn with bollards and parked exit vehicle demonstrating rear-wheel off-tracking.
  - **L3 — The Blind Corner**: Urban canyon intersection with sightline-blocking corner building, outer construction cones, and tight exit recovery demonstrating front-end swing + rear cut-in.
- **Oriented Bounding Box Collisions (`src/engine/collision.ts`)** — SAT polygon-vs-box and polygon-vs-circle detection with curb arc colliders, physical MTV pushback, and live front/rear clearance tracking in centimeters.
- **Signature Feature: TURN TRACE (`src/components/scene/TurnTrace3D.tsx`)** — Live and post-run visualization of the swept vehicle envelope, amber front-wheel tracks, cyan rear-wheel tracks, white center path, emerald reference safe path, red collision pins, minimum clearance measurement connectors, layer toggles, and an interactive timeline replay scrubber with ghost vehicle.
- **AI Driving Coach (`api/coach.ts`)** — Server-side Vercel endpoint calling Gemini `2.5-flash` with strict JSON schema validation (`src/lib/coachValidation.ts`). API key is never exposed to the browser, and a deterministic geometry-based fallback coach (`src/lib/localCoach.ts`) works seamlessly whenever `GEMINI_API_KEY` is unset.

## Controls

| Key | Action |
| --- | --- |
| `W` / `↑` | Accelerate |
| `S` / `↓` | Brake / Reverse |
| `A` / `←` | Steer Left |
| `D` / `→` | Steer Right |
| `Space` | Handbrake |
| `C` | Cycle camera distance (`chase` / `far` / `high`) |
| `T` | Toggle live TURN TRACE visualization |
| `R` | Restart current challenge |
| `Esc` / `P` | Pause |

## Tech Stack

React 19 · Vite · TypeScript · Three.js · React Three Fiber · `@react-three/drei` · Zustand · Tailwind CSS v4 · Framer Motion · Lucide Icons · Gemini API · Vercel Serverless Functions

## Local Development

```bash
npm install
npm run dev
```

To enable live Gemini AI coaching locally or on Vercel, set `GEMINI_API_KEY` in a server-side `.env` file (see `.env.example`) or in your Vercel Project Environment Variables. Never prefix it with `VITE_`.

## Production Build

```bash
npm run build
npm run preview
```

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the repository into [Vercel](https://vercel.com).
3. Add `GEMINI_API_KEY` under **Settings → Environment Variables** (optional — falls back cleanly to the local geometry coach if omitted).
4. Deploy. `vercel.json` routes `/api/*` to the serverless Gemini coach endpoint and serves the SPA cleanly.
