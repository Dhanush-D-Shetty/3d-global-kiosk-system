import * as THREE from 'three';
import { IEngineManager } from '../interfaces/IEngineManager';
import { CameraManager } from '../core/CameraManager';

export class AudioManager implements IEngineManager {
  public readonly id = 'AudioManager';
  private _audioListener: THREE.AudioListener;
  private _cameraManager: CameraManager;

  constructor(cameraManager: CameraManager) {
    this._cameraManager = cameraManager;
    this._audioListener = new THREE.AudioListener();
    this._cameraManager.camera.add(this._audioListener);
  }

  public get listener(): THREE.AudioListener {
    return this._audioListener;
  }

  public playCue(_soundId: string): void {
    // Placeholder audio cue trigger
  }

  public dispose(): void {
    this._cameraManager.camera.remove(this._audioListener);
  }
}
