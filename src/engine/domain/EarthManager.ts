import * as THREE from 'three';
import { IEngineManager } from '../interfaces/IEngineManager';
import { SceneManager } from '../core/SceneManager';
import { MemoryDisposer } from '../utils/MemoryDisposer';

export class EarthManager implements IEngineManager {
  public readonly id = 'EarthManager';
  private _sceneManager: SceneManager;
  private _globeMesh: THREE.Mesh;

  constructor(sceneManager: SceneManager) {
    this._sceneManager = sceneManager;

    const geometry = new THREE.SphereGeometry(100, 64, 64);
    const material = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.7,
      metalness: 0.1
    });

    this._globeMesh = new THREE.Mesh(geometry, material);
    this._globeMesh.name = 'DigitalEarthGlobe';
    this._sceneManager.globeGroup.add(this._globeMesh);
  }

  public get globe(): THREE.Mesh {
    return this._globeMesh;
  }

  public update(_delta: number, time: number): void {
    if (this._globeMesh) {
      this._globeMesh.rotation.y = time * 0.05;
    }
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._globeMesh);
  }
}
