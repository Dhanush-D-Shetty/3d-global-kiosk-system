import * as THREE from 'three';
import { Engine } from './engine/Engine';
import { WorldScene } from './world/WorldScene';
import { GestureType } from './engine/interaction/InteractionEngine';

document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('canvas-container');
  if (!container) return;

  // 1. Initialize Engine
  const engine = new Engine(container, {
    postProcessing: {
      enabled: true,
      bloom: {
        enabled: true,
        strength: 0.8,
        radius: 0.4,
        threshold: 0.45
      },
      toneMapping: THREE.ACESFilmicToneMapping,
      exposure: 1.1
    },
    performance: {
      showStats: true,
      targetFps: 60
    }
  });

  // 2. Instantiate Scene 1 (World Scene)
  const worldScene = new WorldScene(engine, 'worldScene');

  // 3. Start Engine Render Loop
  engine.start();

  // 4. Bind Camera Engine UI Buttons
  const cam = engine.camera;

  const btnIdle = document.getElementById('btn-idle');
  const btnCinematic = document.getElementById('btn-cinematic');
  const btnFollow = document.getElementById('btn-follow');
  const btnZoom = document.getElementById('btn-zoom');
  const btnJfk = document.getElementById('btn-airport-jfk');
  const btnSin = document.getElementById('btn-airport-sin');
  const btnTerminal = document.getElementById('btn-terminal');

  btnIdle?.addEventListener('click', () => {
    cam.startIdleMode();
  });

  btnCinematic?.addEventListener('click', () => {
    cam.playCinematicSequence();
  });

  btnFollow?.addEventListener('click', () => {
    cam.follow(worldScene.moon.mesh, {
      offset: new THREE.Vector3(15, 20, 50),
      smoothness: 0.08
    });
  });

  btnZoom?.addEventListener('click', () => {
    cam.zoomToLatLong(35.6762, 139.6503, 100, 75, 2.2);
  });

  btnJfk?.addEventListener('click', () => {
    cam.focusAirport('JFK', 135, 2.4);
  });

  btnSin?.addEventListener('click', () => {
    cam.focusAirport('SIN', 135, 2.4);
  });

  btnTerminal?.addEventListener('click', () => {
    const terminalCenter = new THREE.Vector3(0, 100, 0);
    cam.focusTerminal(terminalCenter, 30, 2.0);
  });

  // 5. Interaction Engine Gesture Listeners
  const ix = engine.interaction;

  ix.on(GestureType.TAP, (e) => {
    console.log('👇 [InteractionEngine] TAP detected:', e.targetObject ? e.targetObject.name : 'Space');
  });

  ix.on(GestureType.DOUBLE_TAP, (e) => {
    console.log('✌️ [InteractionEngine] DOUBLE TAP detected at:', e.screenX, e.screenY);
    if (e.intersect) {
      cam.zoomTo(e.intersect.point, 65, 1.8);
    }
  });

  ix.on(GestureType.LONG_PRESS, (e) => {
    console.log('⏱️ [InteractionEngine] LONG PRESS detected:', e.targetObject?.name || 'Background');
  });

  ix.on(GestureType.PINCH, (e) => {
    if (e.scale && e.scale !== 1.0) {
      const currentDist = cam.camera.position.distanceTo(cam.target);
      const newDist = THREE.MathUtils.clamp(currentDist / e.scale, 15, 550);
      const dir = cam.camera.position.clone().sub(cam.target).normalize();
      cam.camera.position.copy(cam.target.clone().add(dir.multiplyScalar(newDist)));
    }
  });

  console.log('🎥 Camera & Interaction Engine initialized (Touch, Pinch, Rotate, Momentum, Tap, Double Tap, Long Press, Drag, Physics, Raycasting).');
});
