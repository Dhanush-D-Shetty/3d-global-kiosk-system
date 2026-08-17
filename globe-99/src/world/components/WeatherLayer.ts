import * as THREE from 'three';
import { MemoryDisposer } from '../../engine/utils/MemoryDisposer';

export class WeatherLayer {
  private _mesh: THREE.Mesh;
  private _material: THREE.ShaderMaterial;
  private _rotationSpeed = 0.026;

  constructor(radius = 100, scale = 1.016) {
    const geometry = new THREE.SphereGeometry(radius * scale, 64, 64);

    const vertexShader = `
      varying vec2 vUv;
      varying vec3 vWorldPosition;

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `;

    const fragmentShader = `
      varying vec2 vUv;
      varying vec3 vWorldPosition;

      uniform float time;

      void main() {
        vec3 pos = normalize(vWorldPosition);

        // Weather storm zone mask
        float stormZone = smoothstep(-0.6, 0.6, 1.0 - abs(pos.y * 1.5));

        // High frequency stochastic noise for electric lightning strikes
        float f1 = sin(pos.x * 160.0 + pos.z * 160.0 + floor(time * 14.0) * 19.0);
        float f2 = cos(pos.y * 140.0 - pos.x * 120.0 + floor(time * 18.0) * 23.0);
        float flash = step(0.995, f1 * f2) * stormZone;

        if (flash <= 0.01) {
          discard;
        }

        // Electric cyan-white lightning flare
        vec3 flashColor = vec3(0.85, 0.95, 1.0);

        gl_FragColor = vec4(flashColor, flash * 0.95);
      }
    `;

    this._material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        time: { value: 0 }
      },
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false
    });

    this._mesh = new THREE.Mesh(geometry, this._material);
    this._mesh.name = 'EarthWeatherLightningLayer';
  }

  public get mesh(): THREE.Mesh {
    return this._mesh;
  }

  public update(_delta: number, time: number): void {
    this._material.uniforms.time.value = time;
    this._mesh.rotation.y = time * this._rotationSpeed;
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._mesh);
  }
}
