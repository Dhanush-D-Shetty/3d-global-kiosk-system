import * as THREE from 'three';
import { IEngineManager } from '../interfaces/IEngineManager';
import { SceneManager } from '../core/SceneManager';
import { MemoryDisposer } from '../utils/MemoryDisposer';

export class ParticleManager implements IEngineManager {
  public readonly id = 'ParticleManager';
  private _sceneManager: SceneManager;
  private _particleGroup = new THREE.Group();
  private _dustParticles?: THREE.Points;

  constructor(sceneManager: SceneManager) {
    this._sceneManager = sceneManager;
    this._particleGroup.name = 'ParticleSystemsRoot';
    this._sceneManager.fxGroup.add(this._particleGroup);
    this._initAmbientDust();
  }

  private _initAmbientDust(): void {
    const particleCount = 1000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 500;
      positions[i + 1] = (Math.random() - 0.5) * 500;
      positions[i + 2] = (Math.random() - 0.5) * 500;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: 0x60a5fa,
      size: 1.5,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending
    });

    this._dustParticles = new THREE.Points(geometry, material);
    this._particleGroup.add(this._dustParticles);
  }

  public update(_delta: number, time: number): void {
    if (this._dustParticles) {
      this._dustParticles.rotation.y = time * 0.02;
    }
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._particleGroup);
  }
}
