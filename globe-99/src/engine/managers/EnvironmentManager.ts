import * as THREE from 'three';
import { RendererManager } from './RendererManager';

export class EnvironmentManager {
  private _rendererManager: RendererManager;
  private _pmremGenerator: THREE.PMREMGenerator;

  constructor(rendererManager: RendererManager) {
    this._rendererManager = rendererManager;
    this._pmremGenerator = new THREE.PMREMGenerator(this._rendererManager.renderer);
    this._pmremGenerator.compileEquirectangularShader();
  }

  public setHDREnvironment(scene: THREE.Scene, hdrTexture: THREE.DataTexture, setBackground = false): THREE.WebGLRenderTarget {
    const envMap = this._pmremGenerator.fromEquirectangular(hdrTexture);
    scene.environment = envMap.texture;
    if (setBackground) {
      scene.background = envMap.texture;
    }
    return envMap;
  }

  public setLinearFog(scene: THREE.Scene, color: number | string | THREE.Color, near: number, far: number): void {
    scene.fog = new THREE.Fog(color, near, far);
  }

  public setExp2Fog(scene: THREE.Scene, color: number | string | THREE.Color, density: number): void {
    scene.fog = new THREE.FogExp2(color, density);
  }

  public removeFog(scene: THREE.Scene): void {
    scene.fog = null;
  }

  public setBackgroundColor(scene: THREE.Scene, color: number | string | THREE.Color): void {
    scene.background = new THREE.Color(color);
  }

  public dispose(): void {
    this._pmremGenerator.dispose();
  }
}
