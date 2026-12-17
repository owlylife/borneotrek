================================================================================

BORNEOTREK — MALAYSIAN OFF-ROAD RALLY & CLASSROOM RACING GAME

================================================================================



Live Demo: https://owlylife.github.io/borneotrek/

Location Theme: Sabah, Malaysia (Coastal Asphalt, Red Dirt, Highlands & Rivers)

Platform: Web (Desktop & Mobile-First Landscape 844x390)



--------------------------------------------------------------------------------

OVERVIEW

--------------------------------------------------------------------------------

BorneoTrek is a browser-based 3D off-road rally racing game built with Three.js

and procedural Web Audio synthesis. Designed with Malaysian vehicles and Sabah

terrain in mind, it blends Asphalt 8-inspired arcade racing with classroom-ready

learning gates, smart AI bot drafting, and real-time online multiplayer rooms.



--------------------------------------------------------------------------------

KEY FEATURES (V2.0)

--------------------------------------------------------------------------------

* 22-Vehicle Malaysian Roster:

  Includes 4x4 pickups (Toyota Hilux 2.8 Rogue & GR Sport, Isuzu D-Max 3.0

  X-Terrain, Mitsubishi Triton Athlete, Ford Ranger Wildtrak & Raptor V6,

  BYD Shark 6 & Performance), SUVs/EVs (Suzuki Jimny 5-Door, GWM Tank 300 HEV,

  Proton X30 i-HEV, X50, X70, Omoda C9 PHEV, BYD Sealion 7 Perf, Perodua Ativa

  & Traz), and road cars (Perodua Myvi & Axia, Proton Saga & S70 RS, Honda Civic

  RS e:HEV).

* Authentic Procedural Physics & Audio:

  Spec-driven 0-100 km/h curves, top speeds, turbo lag, spring-mass suspension,

  weight transfer, and fuel economy. Audio is 100% procedural Web Audio API

  (discrete 4-stroke combustion pulses, turbo whistles, warm EV/hybrid inverter

  hum, gravel crunch, mud squelch, and river splashes) with zero external audio

  samples.

* Multi-Stage Sabah Tracks & Weather:

  - Borneo Classic Loop (all-surface circuit with 3D sunken potholes & rivers)

  - Kundasang Hillclimb (highland switchbacks & elevation climb)

  - Tongod-Telupid Mud Trail (laterite clay, deep ruts & river crossings)

  - Weather presets: Golden Dusk, Morning Mist, and Tropical Rain

* Classroom Gate Packs & Post-Race Review:

  Drive through the correct answer lane for Nitro boosts (Math Junior, Math

  Senior, English Grammar, Science Year 6, or Off for pure rally). Includes a

  collapsible post-race review of missed questions with explanations.

* Animated Smart AI Bot Draft:

  Before each solo race, 5 AI bots animate choosing cars using a similarity

  matchmaking algorithm (3-4 matched rivals + 1-2 fun wildcards). Players can

  also manually swap any bot's vehicle before starting.

* 6-Player Online Multiplayer & Projector Spectator Mode:

  Real-time races via Firebase Realtime Database using auto-generated 6-digit

  numeric room codes (100000-999999). Rooms automatically clean up after every

  race. Teachers can enable "Host as Spectator" to project live standings and

  switch between TV Auto, Heli Cam, and Driver Cam.

* Kid-Friendly Durability & Controls:

  Tuned pothole/obstacle resistance for young learners, spinning 3D gear repair

  pickups, gradient car cards with procedural side-profile thumbnails, and

  mobile-first landscape touch controls (split-screen tap-to-steer + Boost /

  Brake buttons).

* Global Leaderboard:

  Cloud-synced via Firebase Firestore with local cache fallback.



--------------------------------------------------------------------------------

TECH STACK

--------------------------------------------------------------------------------

* Rendering: Three.js (r128) + Procedural CanvasTextures & PBR Materials

* Audio: Native Web Audio API (AudioWorklet / ScriptProcessor combustion synth)

* Styling & UI: HTML5, Tailwind CSS (CDN), Custom Motorsport CSS

* Backend / Sync: Firebase Firestore (Leaderboards) & Realtime Database (Multiplayer)

* Build Tool: Python 3 (`build.py` ES module graph verifier & bundler)



--------------------------------------------------------------------------------

PROJECT STRUCTURE

--------------------------------------------------------------------------------

borneotrek/

├── build.py                # ES module verifier & bundler -> dist/bundle.js

├── index.html              # Entry HTML (Three.js, Tailwind, Fonts, main.js)

├── package.json            # Metadata & build script

├── PROJECT.md              # Architecture & developer handoff notes

├── README.txt              # Project documentation

└── src/

    ├── main.js             # Scene, lighting, camera, game loop & multiplayer wiring

    ├── audio/              # EngineSynth.js & Web Audio SFX coordinator

    ├── data/               # catalog.js, stages.js, gatePacks.js, matchmaker.js

    ├── models/             # vehicles.js & lamps.js (procedural 3D cars & optics)

    ├── net/                # multiplayer.js (Firebase RTDB 6-digit rooms)

    ├── physics/            # racer.js (traction, suspension, collisions, AI)

    ├── styles/             # main.css (responsive motorsport UI & touch zones)

    ├── ui/                 # templates.js, index.js, leaderboard.js

    └── world/              # textures.js & track.js (splines, potholes, gates)



--------------------------------------------------------------------------------

LOCAL DEVELOPMENT & BUILD

--------------------------------------------------------------------------------

1. Serve locally (ES modules require an HTTP server):

   python3 -m http.server 8765



2. Open in browser:

   http://localhost:8765/



3. Verify ES module imports, syntax, and bundle:

   python3 build.py



--------------------------------------------------------------------------------

CONTROLS

--------------------------------------------------------------------------------

Desktop:

  W / Up Arrow        Accelerate (when Auto-Gas is off)

  S / Down Arrow      Brake / Reverse

  A / D or Left/Right Steer

  Space / Shift       Activate Nitro / Shockwave Boost

  R                   Recover car to track

  C                   Cycle camera angle (Chase / Near / Hood)

  1 - 6               Focus driver (in Spectator Mode)

  M                   Mute / Unmute audio

  F                   Toggle Fullscreen

  Esc                 Pause / Close modals



Mobile (Landscape Touch):

  Left / Right Half   Tap & hold to steer

  Bottom-Left Button  Brake / Reverse

  Bottom-Right Button Boost / Nitro



--------------------------------------------------------------------------------

DEPLOYMENT

--------------------------------------------------------------------------------

Hosted directly via GitHub Pages from the main branch using relative (./) asset

paths. Push updates to `main` to deploy live.
