import * as THREE from 'three';
import { MemoryDisposer } from '../utils/MemoryDisposer';

export class SceneManager {
  private _scenes = new Map<string, THREE.Scene>();
  private _activeSceneId: string | null = null;
  private _activeScene: THREE.Scene | null = null;

  constructor(defaultSceneId = 'default') {
    this.createScene(defaultSceneId);
    this.setActiveScene(defaultSceneId);
  }

  public createScene(id: string): THREE.Scene {
    if (this._scenes.has(id)) {
      return this._scenes.get(id)!;
    }
    const scene = new THREE.Scene();
    scene.name = `Scene_${id}`;
    this._scenes.set(id, scene);
    return scene;
  }

  public addScene(id: string, scene: THREE.Scene): void {
    this._scenes.set(id, scene);
  }

  public setActiveScene(id: string): THREE.Scene {
    const scene = this._scenes.get(id);
    if (!scene) {
      throw new Error(`SceneManager: Scene with ID '${id}' does not exist.`);
    }
    this._activeSceneId = id;
    this._activeScene = scene;
    return scene;
  }

  public get activeScene(): THREE.Scene {
    if (!this._activeScene) {
      throw new Error('SceneManager: No active scene set.');
    }
    return this._activeScene;
  }

  public get activeSceneId(): string | null {
    return this._activeSceneId;
  }

  public getScene(id: string): THREE.Scene | undefined {
    return this._scenes.get(id);
  }

  public removeScene(id: string): void {
    const scene = this._scenes.get(id);
    if (scene) {
      MemoryDisposer.disposeObject(scene);
      this._scenes.delete(id);
      if (this._activeSceneId === id) {
        this._activeSceneId = null;
        this._activeScene = null;
      }
    }
  }

  public dispose(): void {
    this._scenes.forEach((scene) => MemoryDisposer.disposeObject(scene));
    this._scenes.clear();
    this._activeScene = null;
    this._activeSceneId = null;
  }
}
