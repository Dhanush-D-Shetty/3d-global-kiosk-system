# Next-Gen Interactive 3D Earth & Global Flight System Engine

An enterprise-grade, high-performance 3D interactive WebGL platform built with **TypeScript**, **Three.js**, **Vite**, **Vue 3**, **GSAP**, and **Pinia**. Designed specifically for continuous 24/7 operation, interactive kiosk hardware (4K Portrait/Landscape), digital twin visualization, and real-time global aviation tracking.

---

## 📄 Complete Feature Matrix & Capabilities

### 🌍 1. Living Earth System (`src/world/components/Earth.ts`)
- **Procedural & Multi-Layered Texturing**: High-resolution Earth surface rendering combining daytime landmass texture maps, emissive night city lights, specular ocean gloss maps, and normal bump maps.
- **Dynamic Day/Night Cycle & Axial Tilt**: Earth model rendered with real-world axial tilt ($23.44^\circ$). Day/night line moves dynamically based on directional sunlight.
- **Custom Sun Direction Shaders**: Surface shaders receive real-time light direction uniforms from the cosmic Sun light rig to compute crisp terminator shading and ocean specular reflections.

### 🌫️ 2. Volumetric Atmosphere Scattering (`src/world/components/Atmosphere.ts`)
- **Rayleigh & Mie Scattering Shaders**: Custom GLSL atmospheric rim glow shader wrapping the Earth sphere ($R=100$, atmosphere radius $R=102.5$).
- **Sun Direction Reactivity**: Atmosphere highlights brighten and tint golden-blue along the sunward limb while fading smoothly into deep space on the dark side.

### ☁️ 3. Layered Cloud Sphere & Shadow Mapping (`src/world/components/Clouds.ts`)
- **Independent Atmospheric Rotation**: Cloud sphere ($R=100.8$) rotates independently from the solid Earth ground at a realistic differential speed ($+0.015\times$).
- **Alpha Transparency & Cloud Density**: High-resolution cloud alpha coverage with soft translucency and self-shadowing cues.

### 🌌 4. Polar Aurora Borealis (`src/world/components/Aurora.ts`)
- **Magnetic Pole Luminous Curtains**: Polar plasma glow rendered above the Northern and Southern geomagnetic caps ($R=101.8$).
- **Animated Vertex Shader Wave Distortion**: Dynamic GLSL vertex shader creating undulating, curtain-like wave motion with glowing emerald green and cyan additive blending.

### 🌧️ 5. Volumetric Weather & Storm Fronts (`src/world/components/WeatherLayer.ts`)
- **Global Weather Patterns**: Visualizes dynamic storm clouds, atmospheric low-pressure systems, and precipitation overlays ($R=101.6$).

### 🛰️ 6. Satellite Constellation Network (`src/world/components/Satellites.ts`)
- **Orbital Constellation Array**: Real-time satellites orbiting Earth with procedural solar panel geometries and custom inclination tilt angles.
- **Ground Track Visualization**: Satellites continuously orbit in 3D space with subtle glowing status beacons.

### 🌙 7. 3D Cosmic Environment & Solar System
- **Interactive 3D Moon (`src/world/components/Moon.ts`)**: Detailed Moon mesh orbiting Earth at radius $R=280$ with tidal locking orientation and full camera tracking support.
- **Deep Space Planets (`src/world/components/Planets.ts`)**: Renders solar system planets (Mars, Jupiter, Saturn with 3D ring geometry, Venus) positioned in cosmic coordinates.
- **Dynamic 3D Starfield (`src/world/components/Stars.ts`)**: 3,000 distant stars with realistic stellar color temperature variations (blue, white, yellow, red giants) and subtle brightness twinkling animation.
- **Sun Light Rig & Glare (`src/world/components/Sun.ts`)**: High-intensity directional Sun light positioned at $[350, 180, 250]$ with lens glare flare visuals, driving all scene illumination and shadow maps.
- **Cosmic Particle Dust (`src/world/components/SpaceParticles.ts`)**: 1,500 ambient floating space dust particles with slow orbital drift.

---

### ✈️ 8. High-Performance Global Flight System

#### 🗺️ Spline Path Generator (`src/engine/domain/flight/SplinePathGenerator.ts`)
- **3D Great-Circle Spherical Arcs**: Computes shortest-path spherical curves between 15 major international airport hubs (`JFK`, `LHR`, `HND`, `DXB`, `SIN`, `LAX`, `SYD`, `SFO`, `CDG`, `FRA`, `HKG`, `ICN`, `BNE`, `GRU`, `ORD`).
- **Smooth $C^2$ Altitude Envelope**: 3D Catmull-Rom spline curves with realistic altitude profiling: Ground Level ($R=100$) $\rightarrow$ Takeoff climb $\rightarrow$ Cruising altitude ($R=104.5..110$) $\rightarrow$ Glide slope descent $\rightarrow$ Touchdown flare ($R=100$).
- **Spatial Curvature Estimation**: Samples tangents along path to evaluate angular turn rates for banking physics.

#### 🛩️ Flight Lifecycle & Banking Kinematics (`src/engine/domain/flight/AircraftFlight.ts`)
- **6-Stage Flight State Machine**:
  1. `TAXI_TAKEOFF`: Accelerating on runway, nose pitch rotation (+12°), landing lights ON.
  2. `CLIMB`: Elevating along spline, speed ramping to cruise.
  3. `CRUISE`: Cruising altitude, full airspeed, high-altitude contrails active.
  4. `DESCENT`: Pitch glide angle (-4°), speed deceleration, landing lights ON.
  5. `APPROACH_LANDING`: Runway touchdown flare, deceleration, tire smoke particles.
  6. `GATE_HOLD`: Ground gate turnaround pause (2-5s), then automated relaunch on new international route.
- **Dynamic Roll Banking**: Wing tilt roll angle proportional to path angular velocity and airspeed ($\text{roll} = \text{clamp}(\text{turnDir} \cdot \text{curvature} \cdot v \cdot k, -35^\circ, +35^\circ)$), smoothed via spring-damped exponential lerping.
- **Realistic Orientation Matrix**: Constructs local orthogonal basis vectors ($\vec{\text{Right}}, \vec{\text{Up}}, \vec{\text{Forward}}$) mapped into a 4x4 matrix transform.

#### ⚡ Single-Draw-Call GPU Instancing (`src/engine/domain/flight/AircraftInstancedMesh.ts`)
- **Procedural 3D Jetliner Geometry**: Combined geometry featuring aerodynamic tapered fuselage, cockpit windshield accent, swept main wings with vertical winglets, twin jet engine nacelles under wings, vertical rudder fin, and horizontal stabilizers.
- **Single Draw Call Execution**: Uses `THREE.InstancedMesh` to render **hundreds to 1,000+ simultaneous aircraft in 1 WebGL draw call**.
- **Per-Instance Dynamic Attributes**: Real-time matrix transform updates (`setMatrixAt`) and airline livery color updates (`setColorAt`) for 10 international airlines (British Airways, Singapore Airlines, Emirates, Japan Airlines, Delta Air Lines, Lufthansa, Air France, Qantas, Cathay Pacific, United Airlines).

#### 💡 Aviation Navigation Lighting Suite (`src/engine/domain/flight/NavigationLights.ts`)
- **5 Instanced Light Points per Aircraft**:
  1. **Left Wingtip**: Red position light (port side).
  2. **Right Wingtip**: Green position light (starboard side).
  3. **Tail Strobe**: High-intensity white blinking strobe (0.8s flash frequency).
  4. **Beacon Pulse**: Pulsing red anti-collision strobe (top/bottom fuselage).
  5. **Landing Spotlights**: High-intensity forward white spotlights (active during Takeoff & Landing phases).

#### 💨 Contrails & Particle Trail System (`src/engine/domain/flight/ContrailSystem.ts`)
- **High-Altitude Vapor Condensation Trails**: Fading ribbon particle trails emitted behind jet engines when cruising altitude $> 4.0$ units ($> 30,000\text{ ft}$).
- **Engine Exhaust Thrust Flares**: Fiery amber exhaust particle trails during takeoff climb acceleration.
- **Touchdown Landing Smoke**: Tire friction grey smoke particles flashed upon runway contact.

#### 📦 Flight Object Pool & Spatial LOD (`src/engine/domain/FlightManager.ts` & `FlightPool.ts`)
- **Zero-GC Memory Pool**: Pre-allocated `FlightPool` managing flight state instances to prevent garbage collection frame stutters.
- **Spatial Level of Detail (LOD)**:
  - **LOD 0 (< 90 units from camera)**: Full 3D detailed jet mesh, active engine particles, spotlights, and contrails.
  - **LOD 1 (90 – 280 units)**: Instanced 3D jet mesh, nav lights, contrails.
  - **LOD 2 (> 280 units)**: High-performance GPU instanced imposter marker.

---

### 👆 9. Interaction Engine & Gesture Physics (`src/engine/interaction/InteractionEngine.ts`)
- **Multi-Touch & Mouse Gesture Recognition**:
  - `TAP`: Instant raycasting object selection.
  - `DOUBLE_TAP`: Smooth camera zoom focus to clicked 3D point.
  - `LONG_PRESS`: Triggers contextual spatial selection.
  - `PINCH`: Touch scale pinch-to-zoom camera distance adjustment.
  - `DRAG` & `ROTATE`: Smooth globe rotational pan.
- **Physics Inertial Momentum & Damping**: Damped rotational physics enabling smooth globe spin with friction decay after releasing drag gestures.

---

### 🎥 10. Camera Motion Engine (`src/engine/managers/CameraManager.ts`)
- **GSAP Camera Rigs**: Smooth bezier camera flight paths (`flyTo`, `zoomTo`, `zoomToLatLong`, `focusAirport`, `focusTerminal`).
- **Dynamic Track / Follow Mode**: Locks camera position and lookAt vector relative to any active plane or celestial body (Moon/Satellites) with smooth lerp tracking.
- **Automated Modes**: Automated `Idle Orbit` Earth rotation and multi-axis `Cinematic Sweep` camera sequence.

---

### 🎨 11. Post-Processing & Cinematic Graphics (`src/engine/managers/RendererManager.ts`)
- **ACES Filmic Tone Mapping**: Film-grade dynamic range color grading and exposure control ($1.1\times$).
- **Unreal Bloom Post-Processing**: Selective bloom shader pass (strength `0.8`, radius `0.4`, threshold `0.45`) generating glowing atmosphere rim, sun flares, city light grids, and flashing aviation nav lights.
- **High-DPI Clamping**: Clamped maximum pixel ratio ($1.5\times$) for 60 FPS performance on 4K interactive displays.

---

## 🎛️ Interactive UI Controls & Available Options

The application features a modern glassmorphic interface:

```
+------------------------------------+-------------------------------------------+
| TELEMETRY INSPECTOR (Top-Left)     | FLIGHT CONTROL HUD (Top-Right)            |
| ✈️ DL-253             [CRUISE]      | ✈️ FLIGHT SYSTEM            [350 PLANES]   |
| Airline: Delta Air Lines           | Aircraft Density Slider: [========o====]   |
| Route: FRA ➔ JFK                   | Simulation Speed: [0.5x] [1.0x] [2x] [5x] |
| Altitude: 40,405 ft (8.7u)         | Toggles: [💨 Contrails] [💡 Nav Lights]   |
| Airspeed: 353 knots                | Tracking: [🎯 Follow Plane] [🌐 Orbit]    |
| Banking Roll: -0.7°                |                                           |
| Route Progress: [=======>    ] 40% |                                           |
+------------------------------------+-------------------------------------------+
| CAMERA CONTROLS BAR (Bottom-Center)                                            |
| [🌀 Idle Orbit] [🎬 Cinematic Sweep] [🌙 Follow Moon] [🔍 Zoom Tokyo]          |
| [🛫 Airport JFK] [✈️ Airport SIN] [🏢 Terminal Detail]                         |
+--------------------------------------------------------------------------------+
```

### 1. ✈️ Flight Systems Control HUD (Top-Right Panel)

| Option | Type | Description & Functionality |
| :--- | :--- | :--- |
| **Aircraft Density Slider** | Input Range (`50` – `1000`) | Dynamically adjusts the number of active aircraft traveling around Earth in real-time. Resizes instance draw calls instantly without frame drops. |
| **Aircraft Counter Badge** | Badge (`350 PLANES`) | Displays real-time count of active flights currently managed in the simulation pool. |
| **Simulation Speed (`0.5x`, `1.0x`, `2.0x`, `5.0x`)** | Radio Buttons | Modulates the simulation time scale, accelerating or decelerating flight speeds, state transitions, and contrail emission rates. |
| **`💨 Contrails` Toggle** | Toggle Button | Toggles visibility of high-altitude vapor condensation ribbons and jet engine exhaust flares. |
| **`💡 Nav Lights` Toggle** | Toggle Button | Toggles visibility of aviation navigation lighting suites (wingtip red/green lights, white tail strobes, beacon pulses, landing lights). |
| **`🎯 Follow Plane`** | Action Button | Randomly selects an active aircraft and locks camera into a smooth 3D follow view positioned behind the plane. |
| **`🌐 Orbit Globe`** | Action Button | Disengages camera plane tracking and returns camera to free orbit mode around the Earth. |

---

### 2. 📊 Aircraft Inspector Telemetry Card (Top-Left Panel)
Automatically appears when an aircraft is tracked (via HUD or by **clicking/tapping directly on any plane** on the globe).

| Telemetry Field | Description & Functionality |
| :--- | :--- |
| **Flight Callsign & Phase Badge** | Displays tail flight number (e.g. `✈️ BA-249`) and active flight phase badge (`TAXI_TAKEOFF`, `CLIMB`, `CRUISE`, `DESCENT`, `APPROACH_LANDING`, `GATE_HOLD`). |
| **Airline** | Displays operating airline name (e.g. `British Airways`, `Singapore Airlines`, `Emirates`, `Delta Air Lines`, `Japan Airlines`, `Lufthansa`, `Qantas`, `Air France`, etc.). |
| **Route** | Displays origin and destination airport hub codes (e.g. `LHR ➔ JFK`). |
| **Altitude** | Live altitude reading converted to feet and scene distance units above ground (e.g. `38,500 ft (6.5u)`). |
| **Airspeed** | Calculated knots airspeed (e.g. `485 knots`). |
| **Banking Roll** | Real-time wing tilt roll angle in degrees (e.g. `+14.2°` into turns). |
| **Route Progress Bar %** | Animated progress bar showing exact distance completion percentage along the 3D Great-Circle spline. |

---

### 3. 🎥 Camera Controls Bar (Bottom Center Overlay)

| Option Button | Description & Functionality |
| :--- | :--- |
| **`🌀 Idle Orbit`** | Starts automated slow background rotation around Earth's axis. |
| **`🎬 Cinematic Sweep`** | Executes multi-stage GSAP camera sweep sequence around Earth and space objects. |
| **`🌙 Follow Moon`** | Focuses and tracks camera on the 3D Moon in orbit. |
| **`🔍 Zoom Tokyo`** | Zooms camera to Tokyo coordinates ($35.6762^\circ\text{N}, 139.6503^\circ\text{E}$). |
| **`🛫 Airport (JFK)`** | Focuses camera on John F. Kennedy International Airport (New York). |
| **`✈️ Airport (SIN)`** | Focuses camera on Singapore Changi Airport (Singapore). |
| **`🏢 Terminal Detail`** | Focuses camera on high-detail terminal twin layout. |

---

## 🛠️ Project Structure

```
globe-1/
├── index.html                            # Main HTML layout & Glassmorphic UI overlays
├── package.json                          # Vite, Three.js, GSAP, Vue 3, Pinia dependencies
├── src/
│   ├── main.ts                           # Main entry point & HUD UI event bindings
│   ├── config/
│   │   └── engine.config.ts              # Engine graphics, performance & decoder configs
│   ├── engine/
│   │   ├── Engine.ts                     # Main Engine facade & loop setup
│   │   ├── CoreEngine.ts                 # 16-Manager architecture coordinator
│   │   ├── core/                         # Core scene, camera, renderer, lighting & asset managers
│   │   ├── domain/                       # Domain entities
│   │   │   ├── FlightManager.ts          # Master Flight System orchestrator
│   │   │   ├── EarthManager.ts           # Globe manager
│   │   │   ├── AirportManager.ts         # Digital twin airport manager
│   │   │   ├── WeatherManager.ts         # Volumetric weather manager
│   │   │   └── flight/                   # Flight system sub-modules
│   │   │       ├── SplinePathGenerator.ts # 3D Great-Circle spline math
│   │   │       ├── AircraftFlight.ts     # Flight state machine & banking physics
│   │   │       ├── AircraftInstancedMesh.ts # GPU Instanced 3D jet geometry
│   │   │       ├── NavigationLights.ts   # Aviation nav light strobe system
│   │   │       ├── ContrailSystem.ts     # Vapor trails & particle trails
│   │   │       └── FlightPool.ts         # Pre-allocated object pool
│   │   ├── interaction/                  # Gesture engine (Tap, Pinch, Drag, Physics Damping)
│   │   ├── managers/                     # Resize, Environment, Performance stats managers
│   │   ├── loaders/                      # AssetLoader & ResourceManager (Draco / KTX2)
│   │   └── utils/                        # AnimationLoop & MemoryDisposer
│   └── world/
│       ├── WorldScene.ts                 # Active 3D World Scene composition
│       ├── components/                   # Modular scene graph components
│       │   ├── Earth.ts                  # Living Earth sphere & shaders
│       │   ├── Atmosphere.ts             # Volumetric Rayleigh scattering atmosphere
│       │   ├── Clouds.ts                 # Independent cloud sphere layer
│       │   ├── Aurora.ts                 # Polar Aurora Borealis plasma curtain
│       │   ├── WeatherLayer.ts           # Volumetric weather storm fronts
│       │   ├── Planets.ts                # Deep space solar system planets
│       │   ├── Moon.ts                   # Interactive 3D Moon mesh
│       │   ├── Stars.ts                  # 3,000 star cosmic starfield
│       │   ├── Sun.ts                    # Directional Sun light rig & lens flare
│       │   ├── Satellites.ts             # Orbiting satellite constellation
│       │   ├── FlightRoutes.ts           # 3D Great-Circle route arcs & hub pins
│       │   └── SpaceParticles.ts         # Cosmic dust particle field
│       └── utils/
│           └── EarthTextureGenerator.ts  # Canvas texture generation utilities
```

---

## 🚀 Getting Started

### Installation & Execution

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server with hot reload
npm run dev

# 3. Run strict TypeScript type checks
npm run type-check

# 4. Build production bundle
npm run build

# 5. Preview production build locally
npm run preview
```
