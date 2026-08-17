import * as THREE from 'three';
import { EngineConfig } from './types/engine.types';
import { SceneManager } from './managers/SceneManager';
import { CameraManager } from './managers/CameraManager';
import { RendererManager } from './managers/RendererManager';
import { EnvironmentManager } from './managers/EnvironmentManager';
import { ResizeManager } from './managers/ResizeManager';
import { PerformanceMonitor } from './managers/PerformanceMonitor';
import { AssetLoader } from './loaders/AssetLoader';
import { ResourceManager } from './loaders/ResourceManager';
import { InteractionEngine } from './interaction/InteractionEngine';
import { AnimationLoop, FrameCallback } from './utils/AnimationLoop';

export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  graphics: {
    antialias: true,
    alpha: false,
    maxPixelRatio: 1.5,
    shadows: true,
    shadowMapType: THREE.PCFSoftShadowMap,
    powerPreference: 'high-performance'
  },
  postProcessing: {
    enabled: true,
    bloom: {
      enabled: true,
      strength: 0.8,
      radius: 0.4,
      threshold: 0.85
    },
    toneMapping: THREE.ACESFilmicToneMapping,
    exposure: 1.2
  },
  controls: {
    enableOrbitControls: true,
    enableDamping: true,
    dampingFactor: 0.05,
    minDistance: 5,
    maxDistance: 500
  },
  performance: {
    showStats: true,
    targetFps: 60
  },
  decoders: {
    dracoPath: '/draco/',
    basisPath: '/basis/'
  }
};

export class Engine {
  private _container: HTMLElement;
  private _config: EngineConfig;

  // Managers
  public readonly scene: SceneManager;
  public readonly camera: CameraManager;
  public readonly renderer: RendererManager;
  public readonly environment: EnvironmentManager;
  public readonly resize: ResizeManager;
  public readonly performance: PerformanceMonitor;
  public readonly loader: AssetLoader;
  public readonly resources: ResourceManager;
  public readonly loop: AnimationLoop;
  public readonly interaction: InteractionEngine;

  constructor(container: HTMLElement, customConfig?: Partial<EngineConfig>) {
    this._container = container;
    this._config = {
      ...DEFAULT_ENGINE_CONFIG,
      ...customConfig,
      graphics: { ...DEFAULT_ENGINE_CONFIG.graphics, ...customConfig?.graphics },
      postProcessing: {
        ...DEFAULT_ENGINE_CONFIG.postProcessing,
        ...customConfig?.postProcessing,
        bloom: { ...DEFAULT_ENGINE_CONFIG.postProcessing.bloom, ...customConfig?.postProcessing?.bloom }
      },
      controls: { ...DEFAULT_ENGINE_CONFIG.controls, ...customConfig?.controls },
      performance: { ...DEFAULT_ENGINE_CONFIG.performance, ...customConfig?.performance },
      decoders: { ...DEFAULT_ENGINE_CONFIG.decoders, ...customConfig?.decoders }
    };

    const width = this._container.clientWidth || window.innerWidth;
    const height = this._container.clientHeight || window.innerHeight;

    // 1. Scene & Renderer Initialization
    this.scene = new SceneManager('main');
    this.renderer = new RendererManager(this._container, this._config);

    // 2. Camera & OrbitControls
    this.camera = new CameraManager(this._container, width, height, this._config.controls);

    // 3. Interaction Engine
    this.interaction = new InteractionEngine({
      domElement: this._container,
      camera: this.camera.camera,
      scene: this.scene.activeScene,
      enablePhysicsMomentum: true
    });

    // 4. Environment & Fog
    this.environment = new EnvironmentManager(this.renderer);

    // 5. Loaders & Resource Cache
    this.loader = new AssetLoader(
      this.renderer.renderer,
      this._config.decoders.dracoPath,
      this._config.decoders.basisPath
    );
    this.resources = new ResourceManager(this.loader);

    // 6. Resize Observer
    this.resize = new ResizeManager(this._container, this.camera, this.renderer);

    // 7. Performance & Stats Panel
    this.performance = new PerformanceMonitor(this._container, this._config.performance.showStats);

    // 8. Render Animation Loop
    this.loop = new AnimationLoop(this._config.performance.targetFps);
    this._setupLoop();
  }

  private _setupLoop(): void {
    this.loop.addCallback((delta) => {
      this.performance.begin();

      // Update camera & interaction physics momentum
      this.camera.update(delta);
      this.interaction.setCamera(this.camera.camera);
      this.interaction.setScene(this.scene.activeScene);
      this.interaction.update(delta);

      // Render active scene with active camera
      const activeScene = this.scene.activeScene;
      this.renderer.render(activeScene, this.camera.camera);

      this.performance.end(delta);
    });
  }

  public onTick(cb: FrameCallback): () => void {
    return this.loop.addCallback(cb);
  }

  public start(): void {
    this.loop.start();
  }

  public stop(): void {
    this.loop.stop();
  }

  public dispose(): void {
    this.stop();

    this.loop.dispose();
    this.performance.dispose();
    this.resize.dispose();
    this.resources.dispose();
    this.environment.dispose();
    this.camera.dispose();
    this.renderer.dispose();
    this.scene.dispose();
  }
}
