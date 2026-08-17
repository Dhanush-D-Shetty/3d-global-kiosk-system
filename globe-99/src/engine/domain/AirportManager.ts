import * as THREE from 'three';
import { IEngineManager } from '../interfaces/IEngineManager';
import { SceneManager } from '../core/SceneManager';
import { MemoryDisposer } from '../utils/MemoryDisposer';

export class AirportManager implements IEngineManager {
  public readonly id = 'AirportManager';
  private _sceneManager: SceneManager;
  private _airportGroup = new THREE.Group();

  constructor(sceneManager: SceneManager) {
    this._sceneManager = sceneManager;
    this._airportGroup.name = 'AirportDigitalTwinRoot';
    this._sceneManager.airportGroup.add(this._airportGroup);
    this._initPlaceholderTwin();
  }

  private _initPlaceholderTwin(): void {
    const geometry = new THREE.BoxGeometry(20, 5, 20);
    const material = new THREE.MeshStandardMaterial({ color: 0x3b82f6 });
    const terminal = new THREE.Mesh(geometry, material);
    terminal.name = 'Terminal_Central';
    this._airportGroup.add(terminal);
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._airportGroup);
  }
}
