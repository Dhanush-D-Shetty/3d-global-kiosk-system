# Next-Gen 3D Airport Kiosk Interactive Engine Architecture

An enterprise-grade, production-ready 3D interactive kiosk platform built with Vue 3, TypeScript, Three.js, GSAP, Pinia, and Vite. Designed specifically for 24/7 continuous operation on high-resolution (4K Portrait) interactive kiosk hardware.

## Key Architectural Principles

1. **Three.js-First Execution**: The WebGL frame loop and scene graph run inside a pure TypeScript engine completely decoupled from DOM reactivity.
2. **SOLID Principles**: 16 dedicated managers with Single Responsibility, Interface Segregation, and Dependency Inversion via typed EventBus message passing.
3. **Zero-GC Frame Loop**: Pre-allocated math objects and strict reusable memory buffers to avoid micro-stutters during 60 FPS spatial interactions.
4. **AI-Ready Agentic Integration**: `AIManager` serializes spatial world coordinates, camera vectors, and target nodes into LLM-ready context objects for voice and agentic interactions.

## Engine Managers

| Layer | Manager | Responsibilities |
| :--- | :--- | :--- |
| **Core** | `SceneManager` | `THREE.Scene` graph layers, environment maps, global fog |
| **Core** | `CameraManager` | `THREE.PerspectiveCamera` matrix, GSAP camera motion rigs |
| **Core** | `RendererManager` | `THREE.WebGLRenderer`, shadow maps, ACES filmic tone mapping |
| **Core** | `LightingManager` | Directional lights, ambient rigs, HDRI lighting transitions |
| **Core** | `AssetManager` | Draco GLTF loading, KTX2/Basis textures, loading progress |
| **Core** | `EventManager` | Decoupled pub/sub event bus between engine, UI, and AI |
| **Sub-system** | `ModelManager` | 3D mesh instantiation, LOD management, material overrides |
| **Sub-system** | `AnimationManager` | `THREE.AnimationMixer` clips & GSAP timeline coordination |
| **Sub-system** | `ParticleManager` | Instanced GPU particle systems (dust, weather, flight streams) |
| **Sub-system** | `InteractionManager` | Touch raycasting, gesture recognition, spatial 3D UI anchors |
| **Sub-system** | `AudioManager` | Web Audio API / `THREE.AudioListener` spatial soundscapes |
| **Domain** | `EarthManager` | Interactive 3D globe, lat/long position math, country borders |
| **Domain** | `AirportManager` | 3D airport digital twin, terminal layers, indoor wayfinding |
| **Domain** | `FlightManager` | Real-time flight positioning, instanced plane mesh batching |
| **Domain** | `WeatherManager` | Live weather sync, volumetric clouds, precipitation particle sync |
| **Service** | `AIManager` | Spatial state serialization, AI voice intent execution |

## Getting Started

```bash
# Install dependencies
npm install

# Start local 3D dev server
npm run dev

# Run TypeScript type checks
npm run type-check

# Production build
npm run build
```
