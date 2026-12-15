# ASSET_PROVENANCE.md

Complete asset, typography, UI icon, audio, and 3D media provenance inventory for **ASTRIXOR**.

| Asset Category | Location / Generator | Source / Author | License / Rights | External Network Load? | Status |
|---|---|---|---|---|---|
| **Brand Logo & Crest SVG** | `src/components/AstrixorLogo.tsx`, `public/favicon.svg` | Custom procedural SVG paths created specifically for ASTRIXOR | First-party project asset | No | VERIFIED |
| **3D Car Models & Garage Stage** | `src/vehicles/CarModel.tsx`, `src/components/ShowroomStage.tsx` | Procedural Three.js geometry (lathe/extruded/box meshes, materials) | First-party project code (using Three.js MIT) | No | VERIFIED |
| **Open World, City Buildings, 6-Lane Asphalt & Crosswalk Textures** | `src/world/OpenWorld.tsx`, `src/world/worldMath.ts` | Procedural HTML5 `<canvas>` -> `THREE.CanvasTexture` & instanced geometries | First-party project code | No | VERIFIED |
| **Audio (Engine, Drift Tire Screech, Nitro, Crash, Beeps)** | `src/audio/soundEngine.ts` | Procedural Web Audio API oscillators and filtered noise buffers | First-party project code | No | VERIFIED |
| **UI Icons** | Imported across `src/screens/*`, `src/components/*` | `lucide-react@0.468.0` SVG icon components | ISC License | No | VERIFIED |
| **Orbitron Display Font** (`600, 700, 800, 900`) | `@fontsource/orbitron@5.2.8` (`src/main.tsx` -> `dist/assets/*.woff2`) | The Orbitron Project Authors (bundled via Fontsource) | SIL OFL 1.1 (`OFL-1.1`) | No (bundled locally) | VERIFIED |
| **Rajdhani UI Font** (`500, 600, 700`) | `@fontsource/rajdhani@5.2.6` (`src/main.tsx` -> `dist/assets/*.woff2`) | Indian Type Foundry (bundled via Fontsource) | SIL OFL 1.1 (`OFL-1.1`) | No (bundled locally) | VERIFIED |
| **JetBrains Mono Numeric Font** (`500, 700, 800`) | `@fontsource/jetbrains-mono@5.2.8` (`src/main.tsx` -> `dist/assets/*.woff2`) | The JetBrains Mono Project Authors (bundled via Fontsource) | SIL OFL 1.1 (`OFL-1.1`) | No (bundled locally) | VERIFIED |
| **External Bitmap Images / Videos / MP3s / Stock Models** | None present in `public/` or `src/` | N/A | N/A | None | NOT APPLICABLE |

## Trademark & Naming Note (Manual Legal Clearance Recommended)
- **ASTRIXOR** and **UNLEASH THE ROAD** are original strings used across this project, and fictitious car/event names (e.g., `Astrixor V-Zero`, `Midnight Rush`, `Apex Hunter`, `Horizon Breaker`, `Mountain Fury`, `Velocity Clash`) are used instead of third-party automaker trademarks.
- Formal trademark clearance searches (e.g., IP India Trade Marks Registry, EUIPO, USPTO) have **NOT** been performed (`MANUAL REVIEW REQUIRED` if commercially published).
