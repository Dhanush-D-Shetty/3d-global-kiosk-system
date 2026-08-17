import * as THREE from 'three';
import { IEngineManager } from '../interfaces/IEngineManager';

export class AnimationManager implements IEngineManager {
  public readonly id = 'AnimationManager';
  private _mixers: THREE.AnimationMixer[] = [];

  public createMixer(root: THREE.Object3D): THREE.AnimationMixer {
    const mixer = new THREE.AnimationMixer(root);
    this._mixers.push(mixer);
    return mixer;
  }

  public removeMixer(mixer: THREE.AnimationMixer): void {
    const index = this._mixers.indexOf(mixer);
    if (index !== -1) {
      mixer.stopAllAction();
      this._mixers.splice(index, 1);
    }
  }

  public update(delta: number): void {
    for (let i = 0; i < this._mixers.length; i++) {
      this._mixers[i].update(delta);
    }
  }

  public dispose(): void {
    this._mixers.forEach((mixer) => mixer.stopAllAction());
    this._mixers = [];
  }
}
