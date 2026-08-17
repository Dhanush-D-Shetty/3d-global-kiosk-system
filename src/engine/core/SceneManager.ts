import * as THREE from 'three';
import { IEngineManager } from '../interfaces/IEngineManager';
import { MemoryDisposer } from '../utils/MemoryDisposer';

export class SceneManager implements IEngineManager {
  public readonly id = 'SceneManager';
  private _scene: THREE.Scene;

  // Dedicated Scene Layer Groups for Clean Hierarchy
  public readonly backgroundGroup = new THREE.Group();
  public readonly globeGroup = new THREE.Group();
  public readonly airportGroup = new THREE.Group();
  public readonly fxGroup = new THREE.Group();
  public readonly ui3DGroup = new THREE.Group();

  constructor() {
    this._scene = new THREE.Scene();
    this._scene.name = 'Kiosk3DSceneRoot';
    this._setupGroups();
  }

  public get scene(): THREE.Scene {
    return this._scene;
  }

  private _setupGroups(): void {
    this.backgroundGroup.name = 'BackgroundGroup';
    this.globeGroup.name = 'GlobeGroup';
    this.airportGroup.name = 'AirportGroup';
    this.fxGroup.name = 'FXGroup';
    this.ui3DGroup.name = 'UI3DGroup';

    this._scene.add(this.backgroundGroup);
    this._scene.add(this.globeGroup);
    this._scene.add(this.airportGroup);
    this._scene.add(this.fxGroup);
    this._scene.add(this.ui3DGroup);
  }

  public setFog(color: number, near: number, far: number): void {
    this._scene.fog = new THREE.Fog(color, near, far);
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._scene);
  }
}
