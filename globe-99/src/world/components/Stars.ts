import * as THREE from 'three';
import { MemoryDisposer } from '../../engine/utils/MemoryDisposer';

export class Stars {
  private _points: THREE.Points;

  constructor(count = 3000, minRadius = 600, maxRadius = 1500) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color(0xffffff), // White
      new THREE.Color(0x93c5fd), // Soft Blue
      new THREE.Color(0xfef08a)  // Soft Yellow
    ];

    for (let i = 0; i < count; i++) {
      const radius = minRadius + Math.random() * (maxRadius - minRadius);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const color = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 2.0,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending
    });

    this._points = new THREE.Points(geometry, material);
    this._points.name = 'DeepSpaceStarfield';
  }

  public get points(): THREE.Points {
    return this._points;
  }

  public update(_delta: number, time: number): void {
    this._points.rotation.y = time * 0.002;
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._points);
  }
}
