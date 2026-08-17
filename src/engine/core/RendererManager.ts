import * as THREE from 'three';
import { IEngineManager } from '../interfaces/IEngineManager';
import { ENGINE_CONFIG } from '../../config/engine.config';

export class RendererManager implements IEngineManager {
  public readonly id = 'RendererManager';
  private _renderer: THREE.WebGLRenderer;
  private _container: HTMLElement;

  constructor(container: HTMLElement) {
    this._container = container;
    this._renderer = new THREE.WebGLRenderer({
      antialias: ENGINE_CONFIG.graphics.antialias,
      powerPreference: ENGINE_CONFIG.graphics.powerPreference,
      alpha: false
    });

    this._setupRenderer();
  }

  public get renderer(): THREE.WebGLRenderer {
    return this._renderer;
  }

  private _setupRenderer(): void {
    const width = this._container.clientWidth || window.innerWidth;
    const height = this._container.clientHeight || window.innerHeight;

    this._renderer.setSize(width, height);
    this._renderer.setPixelRatio(Math.min(window.devicePixelRatio, ENGINE_CONFIG.graphics.maxPixelRatio));
    this._renderer.outputColorSpace = THREE.SRGBColorSpace;
    this._renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this._renderer.toneMappingExposure = ENGINE_CONFIG.graphics.toneMappingExposure;

    if (ENGINE_CONFIG.graphics.shadowMapEnabled) {
      this._renderer.shadowMap.enabled = true;
      this._renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    this._container.appendChild(this._renderer.domElement);
  }

  public resize(width: number, height: number): void {
    this._renderer.setSize(width, height);
    this._renderer.setPixelRatio(Math.min(window.devicePixelRatio, ENGINE_CONFIG.graphics.maxPixelRatio));
  }

  public render(scene: THREE.Scene, camera: THREE.Camera): void {
    this._renderer.render(scene, camera);
  }

  public dispose(): void {
    this._renderer.dispose();
    if (this._renderer.domElement && this._renderer.domElement.parentElement) {
      this._renderer.domElement.parentElement.removeChild(this._renderer.domElement);
    }
  }
}
