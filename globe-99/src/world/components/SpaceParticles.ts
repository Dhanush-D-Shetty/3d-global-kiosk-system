import * as THREE from 'three';
import { MemoryDisposer } from '../../engine/utils/MemoryDisposer';

export class SpaceParticles {
  private _points: THREE.Points;

  constructor(count = 1500, radiusRange = { min: 120, max: 400 }) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const radius = radiusRange.min + Math.random() * (radiusRange.max - radiusRange.min);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 1.8,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending
    });

    this._points = new THREE.Points(geometry, material);
    this._points.name = 'SpaceParticlesField';
  }

  public get points(): THREE.Points {
    return this._points;
  }

  public update(_delta: number, time: number): void {
    this._points.rotation.y = time * 0.01;
    this._points.rotation.x = time * 0.005;
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._points);
  }
}
