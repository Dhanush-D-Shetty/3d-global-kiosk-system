import * as THREE from 'three';
import { MemoryDisposer } from '../../engine/utils/MemoryDisposer';

export class Aurora {
  private _mesh: THREE.Mesh;
  private _material: THREE.ShaderMaterial;

  constructor(radius = 100, scale = 1.018) {
    const geometry = new THREE.SphereGeometry(radius * scale, 64, 64);

    const vertexShader = `
      varying vec2 vUv;
      varying vec3 vWorldPosition;
      varying vec3 vWorldNormal;

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `;

    const fragmentShader = `
      varying vec2 vUv;
      varying vec3 vWorldPosition;
      varying vec3 vWorldNormal;

      uniform float time;

      void main() {
        vec3 pos = normalize(vWorldPosition);
        float absY = abs(pos.y);

        // Polar Aurora belt latitude weighting (60° to 88° North and South)
        float polarBand = smoothstep(0.68, 0.90, absY) * (1.0 - smoothstep(0.96, 1.0, absY));

        if (polarBand <= 0.01) {
          discard;
        }

        // Time-scrolling wave noise for curtain curtain motion
        float wave1 = sin(pos.x * 22.0 + pos.z * 18.0 + time * 1.6) * 0.5 + 0.5;
        float wave2 = cos(pos.x * 38.0 - pos.z * 28.0 + time * 2.4) * 0.5 + 0.5;
        float wave3 = sin(pos.x * 50.0 + pos.y * 30.0 - time * 3.0) * 0.5 + 0.5;

        float curtain = wave1 * wave2 * 0.7 + wave3 * 0.3;

        // Color palette: Emerald green (0.06, 0.9, 0.52) to Violet magenta (0.68, 0.28, 0.95)
        vec3 greenColor = vec3(0.06, 0.92, 0.52);
        vec3 violetColor = vec3(0.72, 0.30, 0.96);
        vec3 auroraColor = mix(greenColor, violetColor, curtain * 0.6);

        float intensity = polarBand * (curtain * 0.8 + 0.2);

        gl_FragColor = vec4(auroraColor, intensity * 0.75);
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
    this._mesh.name = 'EarthAuroraCurtains';
  }

  public get mesh(): THREE.Mesh {
    return this._mesh;
  }

  public update(_delta: number, time: number): void {
    this._material.uniforms.time.value = time;
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._mesh);
  }
}
