import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { EngineConfig, PostProcessingConfig } from '../types/engine.types';

export class RendererManager {
  private _renderer: THREE.WebGLRenderer;
  private _container: HTMLElement;
  private _composer: EffectComposer | null = null;
  private _renderPass: RenderPass | null = null;
  private _bloomPass: UnrealBloomPass | null = null;
  private _outputPass: OutputPass | null = null;
  private _postProcessingConfig: PostProcessingConfig;
  private _maxPixelRatio: number;

  constructor(container: HTMLElement, config: EngineConfig) {
    this._container = container;
    this._postProcessingConfig = config.postProcessing;
    this._maxPixelRatio = config.graphics.maxPixelRatio;

    this._renderer = new THREE.WebGLRenderer({
      antialias: config.graphics.antialias,
      alpha: config.graphics.alpha,
      powerPreference: config.graphics.powerPreference
    });

    this._setupRenderer(config.graphics);
    if (this._postProcessingConfig.enabled) {
      this._initPostProcessing(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    }
  }

  public get renderer(): THREE.WebGLRenderer {
    return this._renderer;
  }

  public get composer(): EffectComposer | null {
    return this._composer;
  }

  private _setupRenderer(graphics: EngineConfig['graphics']): void {
    const width = this._container.clientWidth || window.innerWidth;
    const height = this._container.clientHeight || window.innerHeight;

    this._renderer.setSize(width, height);
    this._renderer.setPixelRatio(Math.min(window.devicePixelRatio, this._maxPixelRatio));
    this._renderer.outputColorSpace = THREE.SRGBColorSpace;
    this._renderer.toneMapping = this._postProcessingConfig.toneMapping;
    this._renderer.toneMappingExposure = this._postProcessingConfig.exposure;

    if (graphics.shadows) {
      this._renderer.shadowMap.enabled = true;
      this._renderer.shadowMap.type = graphics.shadowMapType;
    }

    this._container.appendChild(this._renderer.domElement);
  }

  private _initPostProcessing(width: number, height: number): void {
    this._composer = new EffectComposer(this._renderer);
    this._composer.setSize(width, height);

    // Dummy render pass - active scene/camera attached during render tick
    this._renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
    this._composer.addPass(this._renderPass);

    if (this._postProcessingConfig.bloom.enabled) {
      const { strength, radius, threshold } = this._postProcessingConfig.bloom;
      this._bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        strength,
        radius,
        threshold
      );
      this._composer.addPass(this._bloomPass);
    }

    this._outputPass = new OutputPass();
    this._composer.addPass(this._outputPass);
  }

  public setBloomConfig(strength: number, radius: number, threshold: number): void {
    if (this._bloomPass) {
      this._bloomPass.strength = strength;
      this._bloomPass.radius = radius;
      this._bloomPass.threshold = threshold;
    }
  }

  public setToneMapping(toneMapping: THREE.ToneMapping, exposure: number): void {
    this._renderer.toneMapping = toneMapping;
    this._renderer.toneMappingExposure = exposure;
  }

  public resize(width: number, height: number): void {
    this._renderer.setSize(width, height);
    this._renderer.setPixelRatio(Math.min(window.devicePixelRatio, this._maxPixelRatio));

    if (this._composer) {
      this._composer.setSize(width, height);
    }
    if (this._bloomPass) {
      this._bloomPass.resolution.set(width, height);
    }
  }

  public render(scene: THREE.Scene, camera: THREE.Camera): void {
    if (this._postProcessingConfig.enabled && this._composer && this._renderPass) {
      this._renderPass.scene = scene;
      this._renderPass.camera = camera;
      this._composer.render();
    } else {
      this._renderer.render(scene, camera);
    }
  }

  public dispose(): void {
    if (this._composer) {
      this._composer.passes.forEach((pass) => {
        if ('dispose' in pass && typeof pass.dispose === 'function') {
          pass.dispose();
        }
      });
      this._composer = null;
    }

    this._renderer.dispose();
    if (this._renderer.domElement && this._renderer.domElement.parentElement) {
      this._renderer.domElement.parentElement.removeChild(this._renderer.domElement);
    }
  }
}
