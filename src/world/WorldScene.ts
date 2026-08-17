import * as THREE from 'three';
import { Engine } from '../engine/Engine';
import { Earth } from './components/Earth';
import { Atmosphere } from './components/Atmosphere';
import { Clouds } from './components/Clouds';
import { Aurora } from './components/Aurora';
import { WeatherLayer } from './components/WeatherLayer';
import { Planets } from './components/Planets';
import { Moon } from './components/Moon';
import { Stars } from './components/Stars';
import { Sun } from './components/Sun';
import { Satellites } from './components/Satellites';
import { FlightRoutes } from './components/FlightRoutes';
import { SpaceParticles } from './components/SpaceParticles';
import { AirportManager } from '../engine/domain/AirportManager';
import { WarpStreamSystem } from '../engine/domain/flight/WarpStreamSystem';
import { SpatialTransitionManager } from '../engine/domain/SpatialTransitionManager';
import { MemoryDisposer } from '../engine/utils/MemoryDisposer';

export class WorldScene {
  private _engine: Engine;
  private _scene: THREE.Scene;
  private _earthSystemGroup = new THREE.Group();

  // World Components
  public readonly earth: Earth;
  public readonly atmosphere: Atmosphere;
  public readonly clouds: Clouds;
  public readonly aurora: Aurora;
  public readonly weatherLayer: WeatherLayer;
  public readonly planets: Planets;
  public readonly moon: Moon;
  public readonly stars: Stars;
  public readonly sun: Sun;
  public readonly satellites: Satellites;
  public readonly flightRoutes: FlightRoutes;
  public readonly spaceParticles: SpaceParticles;
  public readonly airportManager: AirportManager;
  public readonly warpStream: WarpStreamSystem;
  public readonly spatialTransition: SpatialTransitionManager;

  private _unsubscribeTick?: () => void;

  constructor(engine: Engine, sceneId = 'worldScene') {
    this._engine = engine;
    this._scene = this._engine.scene.createScene(sceneId);
    this._engine.scene.setActiveScene(sceneId);

    this._earthSystemGroup.name = 'EarthSystemGroup';
    // Earth Axial Tilt of 23.44 degrees
    this._earthSystemGroup.rotation.z = THREE.MathUtils.degToRad(23.44);

    // 1. Initialize Modular Living Earth & Cosmic Components
    this.earth = new Earth(100);
    this.atmosphere = new Atmosphere(100, 1.025);
    this.clouds = new Clouds(100, this.earth.textures.cloudsMap);
    this.aurora = new Aurora(100, 1.018);
    this.weatherLayer = new WeatherLayer(100, 1.016);

    this.planets = new Planets();
    this.moon = new Moon(280, 18);
    this.stars = new Stars(3000, 600, 1500);
    this.sun = new Sun(new THREE.Vector3(350, 180, 250));
    this.satellites = new Satellites(12, 100);
    this.flightRoutes = new FlightRoutes(100);
    this.flightRoutes.flightManager.setCamera(this._engine.camera.camera);
    this.spaceParticles = new SpaceParticles(1500);

    // Modular Airport Scene Manager attached to Earth System
    this.airportManager = new AirportManager(this._earthSystemGroup);

    // Speed Line Particle Warp Stream System & Spatial Transition Engine
    this.warpStream = new WarpStreamSystem(1200);
    this.warpStream.setCamera(this._engine.camera.camera);
    this._scene.add(this.warpStream.group);

    this.spatialTransition = new SpatialTransitionManager(
      this._engine.camera,
      this.airportManager,
      this.warpStream
    );

    // Sync Sun light direction with Earth & Atmosphere shaders
    const sunDir = this.sun.light.position.clone().normalize();
    this.earth.setSunDirection(sunDir);
    this.atmosphere.setSunDirection(sunDir);

    // 2. Assemble Scene Graph Hierarchy
    this._assembleScene();

    // 3. Trigger Initial GSAP Camera Entrance Fly-in
    this._animateCameraEntrance();

    // 4. Bind Frame Update Loop
    this._bindTick();
  }

  public get scene(): THREE.Scene {
    return this._scene;
  }

  public get earthSystemGroup(): THREE.Group {
    return this._earthSystemGroup;
  }

  private _assembleScene(): void {
    // Add Living Earth components to tilted Earth System Group
    this._earthSystemGroup.add(this.earth.mesh);
    this._earthSystemGroup.add(this.atmosphere.mesh);
    this._earthSystemGroup.add(this.clouds.group);
    this._earthSystemGroup.add(this.aurora.mesh);
    this._earthSystemGroup.add(this.weatherLayer.mesh);
    this._earthSystemGroup.add(this.satellites.group);
    this._earthSystemGroup.add(this.flightRoutes.group);

    // Add root space objects to active scene
    this._scene.add(this.stars.points);
    this._scene.add(this.sun.group);
    this._scene.add(this.planets.group);
    this._scene.add(this._earthSystemGroup);
    this._scene.add(this.moon.group);
    this._scene.add(this.spaceParticles.points);

    // Dynamic Ambient Fill Lighting
    const ambientLight = new THREE.AmbientLight(0x1e293b, 0.8);
    this._scene.add(ambientLight);

    // Background color
    this._engine.environment.setBackgroundColor(this._scene, 0x030712);
  }

  private _animateCameraEntrance(): void {
    const startPos = new THREE.Vector3(0, 300, 600);
    const endPos = new THREE.Vector3(0, 50, 260);
    const targetPos = new THREE.Vector3(0, 0, 0);

    this._engine.camera.camera.position.copy(startPos);
    this._engine.camera.flyTo(endPos, targetPos, 2.5);
  }

  private _bindTick(): void {
    this._unsubscribeTick = this._engine.onTick((delta, time) => {
      this.earth.update(delta, time);
      this.atmosphere.update(delta, time);
      this.clouds.update(delta, time);
      this.aurora.update(delta, time);
      this.weatherLayer.update(delta, time);
      this.planets.update(delta, time);
      this.moon.update(delta, time);
      this.stars.update(delta, time);
      this.sun.update(delta, time);
      this.satellites.update(delta, time);
      this.flightRoutes.update(delta, time);
      this.spaceParticles.update(delta, time);
      this.airportManager.update(delta, time);
      this.warpStream.update(delta);
    });
  }

  public dispose(): void {
    if (this._unsubscribeTick) {
      this._unsubscribeTick();
    }

    this.spatialTransition.dispose();
    this.warpStream.dispose();
    this.airportManager.dispose();
    this.spaceParticles.dispose();
    this.flightRoutes.dispose();
    this.satellites.dispose();
    this.sun.dispose();
    this.stars.dispose();
    this.moon.dispose();
    this.planets.dispose();
    this.weatherLayer.dispose();
    this.aurora.dispose();
    this.clouds.dispose();
    this.atmosphere.dispose();
    this.earth.dispose();

    MemoryDisposer.disposeObject(this._earthSystemGroup);
    MemoryDisposer.disposeObject(this._scene);
  }
}
