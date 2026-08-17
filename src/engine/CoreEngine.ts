import * as THREE from 'three';
import { EventManager } from './core/EventManager';
import { SceneManager } from './core/SceneManager';
import { CameraManager } from './core/CameraManager';
import { RendererManager } from './core/RendererManager';
import { LightingManager } from './core/LightingManager';
import { AssetManager } from './core/AssetManager';
import { ModelManager } from './sub-systems/ModelManager';
import { AnimationManager } from './sub-systems/AnimationManager';
import { ParticleManager } from './sub-systems/ParticleManager';
import { InteractionManager } from './sub-systems/InteractionManager';
import { AudioManager } from './sub-systems/AudioManager';
import { EarthManager } from './domain/EarthManager';
import { AirportManager } from './domain/AirportManager';
import { FlightManager } from './domain/FlightManager';
import { WeatherManager } from './domain/WeatherManager';
import { AIManager } from './ai/AIManager';
import { EngineEvent } from './interfaces/IEventPayloads';

export class CoreEngine {
  private _container: HTMLElement;
  private _clock = new THREE.Clock();
  private _animFrameId: number | null = null;
  private _isRunning = false;

  // 16 Core Engine Managers
  public readonly events: EventManager;
  public readonly scene: SceneManager;
  public readonly camera: CameraManager;
  public readonly renderer: RendererManager;
  public readonly lighting: LightingManager;
  public readonly assets: AssetManager;
  public readonly models: ModelManager;
  public readonly animation: AnimationManager;
  public readonly particles: ParticleManager;
  public readonly interaction: InteractionManager;
  public readonly audio: AudioManager;
  public readonly earth: EarthManager;
  public readonly airport: AirportManager;
  public readonly flights: FlightManager;
  public readonly weather: WeatherManager;
  public readonly ai: AIManager;

  constructor(container: HTMLElement) {
    this._container = container;

    // 1. Core Layer Instantiation
    this.events = new EventManager();
    this.scene = new SceneManager();
    this.camera = new CameraManager(this._container.clientWidth, this._container.clientHeight);
    this.renderer = new RendererManager(this._container);
    this.lighting = new LightingManager(this.scene);
    this.assets = new AssetManager(this.events);

    // 2. Sub-Systems Instantiation
    this.models = new ModelManager(this.scene);
    this.animation = new AnimationManager();
    this.particles = new ParticleManager(this.scene);
    this.interaction = new InteractionManager(this._container, this.camera, this.scene, this.events);
    this.audio = new AudioManager(this.camera);

    // 3. Domain Entities Instantiation
    this.earth = new EarthManager(this.scene);
    this.airport = new AirportManager(this.scene);
    this.flights = new FlightManager(this.scene);
    this.weather = new WeatherManager(this.lighting);

    // 4. Service / AI Layer
    this.ai = new AIManager(this.events, this.camera);

    this._bindEvents();
  }

  private _bindEvents(): void {
    window.addEventListener('resize', this._onResize);
  }

  private _onResize = (): void => {
    const width = this._container.clientWidth || window.innerWidth;
    const height = this._container.clientHeight || window.innerHeight;
    this.camera.updateAspect(width, height);
    this.renderer.resize(width, height);
    this.events.emit(EngineEvent.ENGINE_RESIZE, { width, height, pixelRatio: window.devicePixelRatio });
  };

  public start(): void {
    if (this._isRunning) return;
    this._isRunning = true;
    this._clock.start();
    this.events.emit(EngineEvent.ENGINE_READY);
    this._tick();
  }

  private _tick = (): void => {
    if (!this._isRunning) return;

    const delta = this._clock.getDelta();
    const elapsedTime = this._clock.getElapsedTime();

    // Manager Updates
    this.camera.update();
    this.animation.update(delta);
    this.particles.update(delta, elapsedTime);
    this.earth.update(delta, elapsedTime);
    this.airport.update(delta, elapsedTime);
    this.flights.update(delta, elapsedTime);

    // Render Frame
    this.renderer.render(this.scene.scene, this.camera.camera);

    this._animFrameId = requestAnimationFrame(this._tick);
  };

  public stop(): void {
    this._isRunning = false;
    if (this._animFrameId !== null) {
      cancelAnimationFrame(this._animFrameId);
      this._animFrameId = null;
    }
  }

  public dispose(): void {
    this.stop();
    window.removeEventListener('resize', this._onResize);

    // Orderly teardown of managers
    this.ai.dispose();
    this.weather.dispose();
    this.flights.dispose();
    this.airport.dispose();
    this.earth.dispose();
    this.audio.dispose();
    this.interaction.dispose();
    this.particles.dispose();
    this.animation.dispose();
    this.models.dispose();
    this.assets.dispose();
    this.lighting.dispose();
    this.renderer.dispose();
    this.camera.dispose();
    this.scene.dispose();
    this.events.dispose();
  }
}
