import * as THREE from 'three';
import { IEngineManager } from '../interfaces/IEngineManager';
import { EventManager } from './EventManager';
import { EngineEvent } from '../interfaces/IEventPayloads';

export class AssetManager implements IEngineManager {
  public readonly id = 'AssetManager';
  private _eventManager: EventManager;
  private _loadingManager: THREE.LoadingManager;
  private _textures = new Map<string, THREE.Texture>();
  private _models = new Map<string, unknown>();

  constructor(eventManager: EventManager) {
    this._eventManager = eventManager;
    this._loadingManager = new THREE.LoadingManager();

    this._loadingManager.onProgress = (_url, itemsLoaded, itemsTotal) => {
      const progress = itemsTotal > 0 ? itemsLoaded / itemsTotal : 1;
      this._eventManager.emit(EngineEvent.ASSETS_PROGRESS, { progress, itemsLoaded, itemsTotal });
    };

    this._loadingManager.onLoad = () => {
      this._eventManager.emit(EngineEvent.ASSETS_LOADED, { ready: true });
    };
  }

  public get loadingManager(): THREE.LoadingManager {
    return this._loadingManager;
  }

  public registerTexture(id: string, texture: THREE.Texture): void {
    this._textures.set(id, texture);
  }

  public getTexture(id: string): THREE.Texture | undefined {
    return this._textures.get(id);
  }

  public registerModel(id: string, model: unknown): void {
    this._models.set(id, model);
  }

  public getModel(id: string): unknown | undefined {
    return this._models.get(id);
  }

  public dispose(): void {
    this._textures.forEach((texture) => texture.dispose());
    this._textures.clear();
    this._models.clear();
  }
}
