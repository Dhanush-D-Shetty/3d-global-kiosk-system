import * as THREE from 'three';
import gsap from 'gsap';
import { MemoryDisposer } from '../../utils/MemoryDisposer';

export class WarpStreamSystem {
  private _group = new THREE.Group();
  private _linesMesh: THREE.LineSegments;
  private _positions: Float32Array;
  private _colors: Float32Array;

  private _particleCount = 1200;
  private _warpIntensity = 0;
  private _warpTween: gsap.core.Tween | null = null;
  private _camera?: THREE.Camera;

  constructor(particleCount = 1200) {
    this._particleCount = particleCount;
    this._group.name = 'WarpStreamSystemGroup';

    const geometry = new THREE.BufferGeometry();
    this._positions = new Float32Array(this._particleCount * 6); // 2 vertices per line segment
    this._colors = new Float32Array(this._particleCount * 6);

    // Initialize line segments around origin
    for (let i = 0; i < this._particleCount; i++) {
      const i6 = i * 6;
      const x = (Math.random() - 0.5) * 80;
      const y = (Math.random() - 0.5) * 80;
      const z = (Math.random() - 0.5) * 200;

      // Start vertex
      this._positions[i6] = x;
      this._positions[i6 + 1] = y;
      this._positions[i6 + 2] = z;

      // End vertex (stretched line segment)
      this._positions[i6 + 3] = x;
      this._positions[i6 + 4] = y;
      this._positions[i6 + 5] = z + 12;

      // Color (Sky blue to white glowing cyan)
      this._colors[i6] = 0.22;     this._colors[i6 + 1] = 0.74;     this._colors[i6 + 2] = 0.97;
      this._colors[i6 + 3] = 1.0;  this._colors[i6 + 4] = 1.0;  this._colors[i6 + 5] = 1.0;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(this._positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('color', new THREE.BufferAttribute(this._colors, 3));

    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      linewidth: 2
    });

    this._linesMesh = new THREE.LineSegments(geometry, lineMat);
    this._linesMesh.frustumCulled = false;
    this._group.add(this._linesMesh);
  }

  public get group(): THREE.Group {
    return this._group;
  }

  public setCamera(camera: THREE.Camera): void {
    this._camera = camera;
  }

  public triggerWarp(duration = 1.8): Promise<void> {
    return new Promise((resolve) => {
      if (this._warpTween) this._warpTween.kill();

      const mat = this._linesMesh.material as THREE.LineBasicMaterial;
      const warpObj = { intensity: 0 };

      this._warpTween = gsap.to(warpObj, {
        intensity: 1,
        duration: duration * 0.5,
        yoyo: true,
        repeat: 1,
        ease: 'power2.inOut',
        onUpdate: () => {
          this._warpIntensity = warpObj.intensity;
          mat.opacity = this._warpIntensity * 0.9;
        },
        onComplete: () => {
          this._warpIntensity = 0;
          mat.opacity = 0;
          resolve();
        }
      });
    });
  }

  public update(_delta: number): void {
    if (this._warpIntensity <= 0.01) return;

    if (this._camera) {
      // Follow camera orientation and position
      this._group.position.copy(this._camera.position);
      this._group.quaternion.copy(this._camera.quaternion);
    }

    const posAttr = this._linesMesh.geometry.attributes.position as THREE.BufferAttribute;
    const speed = this._warpIntensity * 120.0;

    for (let i = 0; i < this._particleCount; i++) {
      const i6 = i * 6;

      // Animate Z stream lines past camera
      this._positions[i6 + 2] += speed;
      this._positions[i6 + 5] += speed;

      if (this._positions[i6 + 2] > 100) {
        this._positions[i6 + 2] = -150;
        this._positions[i6 + 5] = -138;
      }
    }

    posAttr.needsUpdate = true;
  }

  public dispose(): void {
    if (this._warpTween) this._warpTween.kill();
    MemoryDisposer.disposeObject(this._group);
  }
}
