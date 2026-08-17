import * as THREE from 'three';
import { IEngineManager } from '../interfaces/IEngineManager';
import { SceneManager } from './SceneManager';

export class LightingManager implements IEngineManager {
  public readonly id = 'LightingManager';
  private _sceneManager: SceneManager;
  private _ambientLight: THREE.AmbientLight;
  private _sunLight: THREE.DirectionalLight;
  private _rimLight: THREE.DirectionalLight;

  constructor(sceneManager: SceneManager) {
    this._sceneManager = sceneManager;

    this._ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this._sunLight = new THREE.DirectionalLight(0xffffff, 1.5);
    this._sunLight.position.set(100, 150, 100);
    this._sunLight.castShadow = true;
    this._sunLight.shadow.mapSize.width = 2048;
    this._sunLight.shadow.mapSize.height = 2048;

    this._rimLight = new THREE.DirectionalLight(0x3b82f6, 0.8);
    this._rimLight.position.set(-100, -50, -100);

    this._initLights();
  }

  private _initLights(): void {
    this._sceneManager.scene.add(this._ambientLight);
    this._sceneManager.scene.add(this._sunLight);
    this._sceneManager.scene.add(this._rimLight);
  }

  public setMood(ambientIntensity: number, sunIntensity: number, sunColor: number): void {
    this._ambientLight.intensity = ambientIntensity;
    this._sunLight.intensity = sunIntensity;
    this._sunLight.color.setHex(sunColor);
  }

  public dispose(): void {
    this._sceneManager.scene.remove(this._ambientLight);
    this._sceneManager.scene.remove(this._sunLight);
    this._sceneManager.scene.remove(this._rimLight);
  }
}
