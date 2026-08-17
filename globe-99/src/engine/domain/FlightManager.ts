import * as THREE from 'three';
import { IEngineManager } from '../interfaces/IEngineManager';
import { SceneManager } from '../core/SceneManager';
import { MemoryDisposer } from '../utils/MemoryDisposer';

export class FlightManager implements IEngineManager {
  public readonly id = 'FlightManager';
  private _sceneManager: SceneManager;
  private _flightGroup = new THREE.Group();

  constructor(sceneManager: SceneManager) {
    this._sceneManager = sceneManager;
    this._flightGroup.name = 'FlightTrajectoriesRoot';
    this._sceneManager.globeGroup.add(this._flightGroup);
  }

  public update(_delta: number, _time: number): void {
    // Flight trajectory animations & instanced plane matrix updates
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._flightGroup);
  }
}
