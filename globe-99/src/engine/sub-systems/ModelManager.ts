import * as THREE from 'three';
import { IEngineManager } from '../interfaces/IEngineManager';
import { SceneManager } from '../core/SceneManager';
import { MemoryDisposer } from '../utils/MemoryDisposer';

export class ModelManager implements IEngineManager {
  public readonly id = 'ModelManager';
  private _sceneManager: SceneManager;
  private _modelsGroup = new THREE.Group();

  constructor(sceneManager: SceneManager) {
    this._sceneManager = sceneManager;
    this._modelsGroup.name = 'ModelManagerContainer';
    this._sceneManager.scene.add(this._modelsGroup);
  }

  public addModel(name: string, model: THREE.Object3D): void {
    model.name = name;
    this._modelsGroup.add(model);
  }

  public removeModel(name: string): void {
    const object = this._modelsGroup.getObjectByName(name);
    if (object) {
      MemoryDisposer.disposeObject(object);
    }
  }

  public getModel(name: string): THREE.Object3D | undefined {
    return this._modelsGroup.getObjectByName(name);
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._modelsGroup);
  }
}
