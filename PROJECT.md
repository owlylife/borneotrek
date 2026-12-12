# BORNEOTREK — Malaysian Off-Road Math Rally

## Project Root Directory
`/home/russeljunior/.gemini/antigravity/scratch/borneotrek`

*(Serve locally with `python3 -m http.server 8765 --directory /home/russeljunior/.gemini/antigravity/scratch/borneotrek` -> `http://localhost:8765/`, and verify ES modules/CSS with `python3 build.py`.)*

---

## File Structure
```text
/home/russeljunior/.gemini/antigravity/scratch/borneotrek/
├── build.py                # ES module graph verifier, block-comment checker & bundler -> dist/bundle.js
├── index.html              # Entry HTML loading Tailwind, Three.js r128, Google Fonts, main.css & src/main.js
├── package.json            # Project metadata ("build": "python3 build.py")
├── PROJECT.md              # Project overview & handoff reference
└── src/
    ├── main.js             # Scene setup, evening lighting/fog, CubeTexture env map, camera, game loop & audio hookup
    ├── audio/
    │   ├── EngineSynth.js  # Zero-sample Web Audio combustion-pulse synthesizer (discrete firing pulses, DSP chain)
    │   └── index.js        # Pure Web Audio coordinator (surface, nitro, countdown, math gate, pothole & pickup SFX)
    ├── data/
    │   └── catalog.js      # Track/physics constants, surface zones, srgb() helper & 11-vehicle VEHICLE_CATALOG
    ├── models/
    │   └── vehicles.js     # Procedural Three.js vehicle builder (Bezier ExtrudeGeometry, Lathe tires, DRLs, physical glass)
    ├── physics/
    │   └── racer.js        # Racer entity: 0-100 & top-speed curves, turbo lag, fuel, 3D pothole dip & obstacle/gate collisions
    ├── styles/
    │   └── main.css        # Brutalist motorsport CSS (#0D0F12, #F4F1EA, #FF4D00, 0px corners, 12deg polygon dividers)
    ├── ui/
    │   ├── index.js        # UI controller (garage ticker, 10-block LED gauges, HUD telemetry, minimap & math popup)
    │   └── templates.js    # Brutalist HUD, garage showcase, pause modal & finish/wrecked overlay HTML templates
    └── world/
        ├── textures.js     # High-res (1024x1024 / 512x512) procedural sRGB textures & fuel bottle mesh
        └── track.js        # TrackSystem spline, Borneo evening world, literal 3D potholes, sealed MathGateSystem & particles
```

---

## Current Progress Summary

### 1. Modular ES Architecture & Verification Tooling
- Refactored the standalone prototype into clean ES modules under `src/` with [build.py](file:///home/russeljunior/.gemini/antigravity/scratch/borneotrek/build.py) verifying imports/exports, balanced delimiters, unterminated block comments, and CSS braces into `dist/bundle.js`.

### 2. 11 Malaysian Vehicles, Specs & Physics
- **Roster (`src/data/catalog.js`)**: Toyota Hilux 2.8 Rogue, Isuzu D-Max 3.0 X-Terrain, Mitsubishi Triton Athlete, BYD Shark 6 PHEV, Ford Ranger Wildtrak, Proton X50, Proton X70, Perodua Ativa 1.0 Turbo AV, Perodua Myvi 1.5 AV, Perodua Axia 1.0 AV, and Proton Saga 1.5 Premium — each with distinct vivid sRGB paint, real-world power/torque/weight/dimensions/tyres, fuel economy (`L/100km`), and 0–100 km/h + top-speed curves.
- **Physics (`src/physics/racer.js`)**: Smooth spline track (`TrackSystem`) preventing terrain clipping on tight turns, wheel-dip tracking into literal 3D asphalt potholes, spatial-hashed rock/tree/pillar collision resolution, and hard lateral funnel clamping around active Math Gates so exterior bypassing is blocked.

### 3. Fine-Resolution Procedural 3D Vehicles (`src/models/vehicles.js`)
- Built without coarse `BoxGeometry` stacking (`0` boxes > `0.30m`).
- Traces 2D `THREE.Shape` side silhouettes (`bezierCurveTo` / `quadraticCurveTo`) extruded via `THREE.ExtrudeGeometry` (`bevelSegments: 4`, `bevelSize: 0.04`, `bevelThickness: 0.04`) with triangle subdivision, inward upper-cabin tumblehome taper, and crease-aware smooth normals.
- Concentric `absarc` semicircular wheel-arch cutouts with recessed dark inner fender drums and `TorusGeometry` flares, 28-segment grooved `LatheGeometry` tires, multi-spoke rims, brake rotors, painted calipers, radial-gradient tire contact shadows, recessed slatted grilles, `TubeGeometry` per-brand LED DRL/tail-lamp lightguides, and flush `MeshPhysicalMaterial` (`roughness: 0.08`, `clearcoat: 1.0`, `reflectivity: 0.9`) windshields/windows.

### 4. Evening Borneo World, Literal 3D Potholes & Sealed Math Gates (`src/world/track.js`, `src/world/textures.js`)
- Golden-dusk sky dome with stars, low evening sun, twilight `FogExp2`, `CubeTexture` dusk reflection map, dynamic player headlights, and 2048px shadows.
- High-resolution (`1024x1024` / `512x512`) sRGB surface textures for pothole asphalt, Sabah red dirt, highland gravel, and flowing river crossings.
- Literal sunken 3D asphalt pothole craters with rainwater puddle discs and broken asphalt chunks, plus angled orange/white chevron barrier wings and solid colliders sealing the outside of every Math Gate.

### 5. Brutalist Motorsport UI (`src/styles/main.css`, `src/ui/templates.js`, `src/ui/index.js`)
- Zero `backdrop-filter: blur()`, zero `border-radius > 0px`, zero soft drop shadows, and zero glowing gradient borders.
- Matte `#0D0F12`, `#F4F1EA`, and `#FF4D00` blocks with `12deg` `clip-path: polygon(...)` dividers, discrete 10-block LED tick gauges in both garage and HUD, a full-bleed live bottom spec ticker-tape strip (`01`–`11`), 360° drag-to-spin garage showcase, and an unobstructed bottom-center `#math-popup`.

### 6. Procedural Web Audio Combustion Synthesizer (`src/audio/EngineSynth.js`, `src/audio/index.js`)
- 100% procedural native Web Audio API (no external samples, no Tone.js, no continuous sawtooth/square engine oscillators).
- `AudioWorkletNode` (`BorneoCombustionProcessor` via inline `Blob` URL with `ScriptProcessorNode` fallback) computing discrete 4-stroke firing pulses `(RPM / 60) * (cylinders / 2)` Hz with cycle-to-cycle jitter, per-car profiles (3-cyl/I4 VVT-i rasp + lift-off BOV chirp, X50/X70 turbo whistle + 7DCT shift torque-cut dips, Ranger/D-Max/Hilux/Triton diesel clatter + low-end rumble, Shark 6 EV inverter whine + 1.5T pulses), `WaveShaperNode` soft-clipping, throttle-modulated low-pass `BiquadFilterNode`, and stereo procedural `ConvolverNode` IR.
