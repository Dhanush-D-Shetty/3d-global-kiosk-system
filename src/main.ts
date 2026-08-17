import * as THREE from 'three';
import { Engine } from './engine/Engine';
import { WorldScene } from './world/WorldScene';
import { GestureType } from './engine/interaction/InteractionEngine';
import { SpatialLevel } from './engine/domain/SpatialTransitionManager';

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
  const flightManager = worldScene.flightRoutes.flightManager;

  // 3. Start Engine Render Loop
  engine.start();

  // 4. Bind Flight System HUD UI Controls
  const aircraftSlider = document.getElementById('aircraft-slider') as HTMLInputElement;
  const countBadge = document.getElementById('count-badge');
  const sliderVal = document.getElementById('slider-val');

  if (aircraftSlider) {
    aircraftSlider.addEventListener('input', (e) => {
      const val = parseInt((e.target as HTMLInputElement).value, 10);
      flightManager.setAircraftCount(val);
      if (countBadge) countBadge.textContent = `${val} PLANES`;
      if (sliderVal) sliderVal.textContent = `${val}`;
    });
  }

  // Speed buttons
  const speedBtns = document.querySelectorAll('.speed-btn');
  speedBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      speedBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const speed = parseFloat(btn.getAttribute('data-speed') || '1.0');
      flightManager.simulationSpeed = speed;
    });
  });

  // Toggles
  const btnContrails = document.getElementById('btn-toggle-contrails');
  btnContrails?.addEventListener('click', () => {
    flightManager.showContrails = !flightManager.showContrails;
    btnContrails.classList.toggle('active', flightManager.showContrails);
  });

  const btnLights = document.getElementById('btn-toggle-lights');
  btnLights?.addEventListener('click', () => {
    flightManager.showNavLights = !flightManager.showNavLights;
    btnLights.classList.toggle('active', flightManager.showNavLights);
  });

  // Plane Tracking
  const btnTrackRandom = document.getElementById('btn-track-random');
  const btnStopTrack = document.getElementById('btn-stop-track');

  btnTrackRandom?.addEventListener('click', () => {
    const active = flightManager.flightPool.getActiveFlights();
    if (active.length > 0) {
      const randomPlane = active[Math.floor(Math.random() * active.length)];
      flightManager.trackFlight(randomPlane);
    }
  });

  btnStopTrack?.addEventListener('click', () => {
    flightManager.trackFlight(null);
    engine.camera.startIdleMode();
  });

  // Telemetry UI Elements
  const telemetryPanel = document.getElementById('telemetry-panel');
  const tFlightNo = document.getElementById('t-flight-no');
  const tPhase = document.getElementById('t-phase');
  const tAirline = document.getElementById('t-airline');
  const tRoute = document.getElementById('t-route');
  const tAlt = document.getElementById('t-alt');
  const tSpeed = document.getElementById('t-speed');
  const tRoll = document.getElementById('t-roll');
  const tProgressPct = document.getElementById('t-progress-pct');
  const tProgressBar = document.getElementById('t-progress-bar');

  // Frame Loop update for plane camera tracking & telemetry card
  const raycaster = new THREE.Raycaster();
  const mouseVec = new THREE.Vector2();

  engine.onTick((_delta, _time) => {
    const tracked = flightManager.trackedFlight;

    if (tracked && tracked.position) {
      // 1. Follow plane camera smoothing
      const planePos = tracked.position;
      const planeForward = tracked.forward;
      const planeUp = tracked.up;

      // Position camera slightly behind and above tracked aircraft
      const camOffset = planeForward.clone().multiplyScalar(-16).add(planeUp.clone().multiplyScalar(5));
      const targetCamPos = planePos.clone().add(camOffset);

      engine.camera.camera.position.lerp(targetCamPos, 0.1);
      engine.camera.camera.lookAt(planePos);
      engine.camera.target.copy(planePos);

      // 2. Update Telemetry Card
      if (telemetryPanel) telemetryPanel.style.display = 'flex';
      if (tFlightNo) tFlightNo.textContent = `✈️ ${tracked.flightNumber}`;
      if (tPhase) tPhase.textContent = tracked.phase;
      if (tAirline) tAirline.textContent = tracked.airline;
      if (tRoute) tRoute.textContent = `${tracked.origin.code} ➔ ${tracked.destination.code}`;

      const altFt = Math.round(30000 + tracked.currentAltitude * 1200);
      if (tAlt) tAlt.textContent = `${altFt.toLocaleString()} ft (${tracked.currentAltitude.toFixed(1)}u)`;

      const speedKnots = Math.round(tracked.currentSpeed * 10000);
      if (tSpeed) tSpeed.textContent = `${speedKnots} knots`;

      const rollDeg = (THREE.MathUtils.radToDeg(tracked.roll)).toFixed(1);
      if (tRoll) tRoll.textContent = `${rollDeg}°`;

      const pct = Math.round(tracked.progress * 100);
      if (tProgressPct) tProgressPct.textContent = `${pct}%`;
      if (tProgressBar) tProgressBar.style.width = `${pct}%`;
    } else {
      if (telemetryPanel) telemetryPanel.style.display = 'none';
    }
  });

  // 5. Click/Tap on canvas to pick plane OR Terminal 3D POI Zone Marker
  const ix = engine.interaction;
  const cam = engine.camera;
  const indoorNav = worldScene.airportManager.indoorNav;
  const zoneInspector = document.getElementById('zone-inspector');
  const zName = document.getElementById('z-name');
  const zStatus = document.getElementById('z-status');
  const zCategory = document.getElementById('z-category');
  const zFloor = document.getElementById('z-floor');
  const zDesc = document.getElementById('z-desc');
  const zoneBtns = document.querySelectorAll('.zone-btn');

  // Collapsible Terminal Drawer Toggle
  const drawerHeader = document.getElementById('drawer-toggle-header');
  const drawerGrid = document.getElementById('drawer-grid');
  const drawerBtn = document.getElementById('drawer-toggle-btn');

  drawerHeader?.addEventListener('click', () => {
    if (drawerGrid) {
      drawerGrid.classList.toggle('collapsed');
      const isCollapsed = drawerGrid.classList.contains('collapsed');
      if (drawerBtn) drawerBtn.textContent = isCollapsed ? '12 AREAS ▲' : '12 AREAS ▼';
    }
  });

  const selectTerminalZone = (zoneId: string) => {
    const poi = indoorNav.selectPOI(zoneId);
    if (!poi) return;

    // 1. Highlight UI button
    zoneBtns.forEach((b) => {
      if (b.getAttribute('data-zone') === zoneId) b.classList.add('active');
      else b.classList.remove('active');
    });

    // 2. Make terminal roof completely disappear for clear 3D interior visibility
    worldScene.airportManager.terminal.setDissolveProgress(1.0);

    // 3. Update Zone Inspector Telemetry Card
    if (zoneInspector) zoneInspector.style.display = 'flex';
    if (zName) zName.textContent = `${poi.icon} ${poi.label}`;
    if (zStatus) zStatus.textContent = poi.status;
    if (zCategory) zCategory.textContent = poi.category;
    if (zFloor) zFloor.textContent = poi.floor;
    if (zDesc) zDesc.textContent = poi.description;

    // 4. Smooth camera focus flight to selected 3D zone (disable auto-idle to prevent snapback)
    cam.setAutoIdleEnabled(false);
    flightManager.trackFlight(null);

    const poiWorldPos = worldScene.airportManager.group.localToWorld(poi.position.clone());
    const airportNormal = poiWorldPos.clone().normalize();
    const upVec = new THREE.Vector3(0, 1, 0);
    const sideVec = new THREE.Vector3().crossVectors(airportNormal, upVec).normalize();
    const elevatedNormal = airportNormal.clone().add(upVec.multiplyScalar(0.25)).add(sideVec.multiplyScalar(0.15)).normalize();

    // Position camera at a wide high-angle overview distance (46u height, FOV 48)
    // so nearby shops, concourses, and wayfinding paths are fully visible!
    const camTargetPos = poiWorldPos.clone().add(elevatedNormal.multiplyScalar(46));

    cam.transitionTo(camTargetPos, poiWorldPos, { duration: 1.8, fov: 48 });
  };

  ix.on(GestureType.TAP, (e) => {
    if (e.screenX !== undefined && e.screenY !== undefined) {
      const rect = container.getBoundingClientRect();
      mouseVec.x = ((e.screenX - rect.left) / rect.width) * 2 - 1;
      mouseVec.y = -((e.screenY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouseVec, engine.camera.camera);

      // Check if user clicked a 3D Terminal POI Pin Marker
      const clickedPOI = indoorNav.getPOIFromRay(raycaster.ray);
      if (clickedPOI) {
        console.log('📍 Picked Terminal Zone:', clickedPOI.label);
        selectTerminalZone(clickedPOI.id);
        return;
      }

      // Check if user clicked an Aircraft
      const clickedFlight = flightManager.getClosestFlightToRay(raycaster.ray, 12);
      if (clickedFlight) {
        console.log('✈️ Picked Aircraft:', clickedFlight.flightNumber);
        flightManager.trackFlight(clickedFlight);
      }
    }
  });

  // Bind 12 Terminal Area UI Drawer buttons
  zoneBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const zoneId = btn.getAttribute('data-zone');
      if (zoneId) selectTerminalZone(zoneId);
    });
  });

  document.getElementById('btn-guide-zone')?.addEventListener('click', () => {
    if (indoorNav.selectedPOI) {
      selectTerminalZone(indoorNav.selectedPOI.id);
    }
  });

  // Camera and Action preset buttons
  const cameraBtns = document.querySelectorAll('.camera-btn');

  const setActiveBtn = (id: string) => {
    cameraBtns.forEach((b) => b.classList.remove('active'));
    document.getElementById(id)?.classList.add('active');
  };

  document.getElementById('btn-idle')?.addEventListener('click', () => {
    setActiveBtn('btn-idle');
    flightManager.trackFlight(null);
    if (zoneInspector) zoneInspector.style.display = 'none';
    cam.startIdleMode();
  });

  document.getElementById('btn-cinematic')?.addEventListener('click', () => {
    setActiveBtn('btn-cinematic');
    flightManager.trackFlight(null);
    if (zoneInspector) zoneInspector.style.display = 'none';
    cam.playCinematicSequence();
  });

  document.getElementById('btn-airport-jfk')?.addEventListener('click', () => {
    setActiveBtn('btn-airport-jfk');
    flightManager.trackFlight(null);
    if (zoneInspector) zoneInspector.style.display = 'none';
    cam.focusAirport('JFK', 135, 2.4);
    worldScene.airportManager.terminal.setDissolveProgress(0.0);
    worldScene.airportManager.riseFromEarth(2.4);
  });

  document.getElementById('btn-rise-airport')?.addEventListener('click', () => {
    setActiveBtn('btn-rise-airport');
    flightManager.trackFlight(null);
    if (zoneInspector) zoneInspector.style.display = 'none';
    cam.focusAirport('JFK', 110, 2.2);
    worldScene.airportManager.terminal.setDissolveProgress(0.0);
    worldScene.airportManager.setRiseProgress(0.0);
    worldScene.airportManager.riseFromEarth(2.5);
  });

  document.getElementById('btn-terminal')?.addEventListener('click', () => {
    setActiveBtn('btn-terminal');
    flightManager.trackFlight(null);
    const jfkWorldPos = new THREE.Vector3(-19.5, 65.1, -73.4);
    cam.focusTerminal(jfkWorldPos, 46, 2.0);
    worldScene.airportManager.terminal.setDissolveProgress(1.0); // Make roof disappear
  });

  document.getElementById('btn-indoor-nav')?.addEventListener('click', () => {
    setActiveBtn('btn-indoor-nav');
    flightManager.trackFlight(null);
    selectTerminalZone('poi_gate');
  });

  document.getElementById('btn-tower-view')?.addEventListener('click', () => {
    setActiveBtn('btn-tower-view');
    flightManager.trackFlight(null);
    if (zoneInspector) zoneInspector.style.display = 'none';
    const jfkWorldPos = new THREE.Vector3(-19.5, 65.1, -73.4);
    cam.focusTerminal(jfkWorldPos.clone().add(new THREE.Vector3(5, 5, -5)), 25, 2.0);
  });

  // Spatial Stepper Navigation Controls (World -> Country -> Airport -> Terminal -> Indoor Nav)
  const spatialTrans = worldScene.spatialTransition;
  const stepperBtns = document.querySelectorAll('.stepper-btn');

  spatialTrans.onLevelChange((level) => {
    stepperBtns.forEach((b) => {
      const lvlAttr = b.getAttribute('data-level');
      if (lvlAttr === level) {
        b.classList.add('active');
      } else if (lvlAttr) {
        b.classList.remove('active');
      }
    });

    if (level === SpatialLevel.TERMINAL || level === SpatialLevel.INDOOR_NAVIGATION) {
      worldScene.airportManager.terminal.setDissolveProgress(1.0);
    }
  });

  document.getElementById('step-world')?.addEventListener('click', () => {
    flightManager.trackFlight(null);
    if (zoneInspector) zoneInspector.style.display = 'none';
    spatialTrans.transitionToLevel(SpatialLevel.WORLD, 2.5);
  });

  document.getElementById('step-country')?.addEventListener('click', () => {
    flightManager.trackFlight(null);
    if (zoneInspector) zoneInspector.style.display = 'none';
    spatialTrans.transitionToLevel(SpatialLevel.COUNTRY, 2.5);
  });

  document.getElementById('step-airport')?.addEventListener('click', () => {
    flightManager.trackFlight(null);
    if (zoneInspector) zoneInspector.style.display = 'none';
    spatialTrans.transitionToLevel(SpatialLevel.AIRPORT, 2.5);
  });

  document.getElementById('step-terminal')?.addEventListener('click', () => {
    flightManager.trackFlight(null);
    spatialTrans.transitionToLevel(SpatialLevel.TERMINAL, 2.5);
  });

  document.getElementById('step-indoor')?.addEventListener('click', () => {
    flightManager.trackFlight(null);
    spatialTrans.transitionToLevel(SpatialLevel.INDOOR_NAVIGATION, 2.5);
  });

  document.getElementById('btn-auto-tour')?.addEventListener('click', () => {
    flightManager.trackFlight(null);
    if (zoneInspector) zoneInspector.style.display = 'none';
    spatialTrans.autoSequenceTour(2.5);
  });

  console.log('🚀 SkyPort 3D Engine & Digital Twin online!');
});
