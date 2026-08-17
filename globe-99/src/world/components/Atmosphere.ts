import * as THREE from 'three';
import { MemoryDisposer } from '../../engine/utils/MemoryDisposer';

export class Atmosphere {
  private _mesh: THREE.Mesh;
  private _material: THREE.ShaderMaterial;

  constructor(radius = 100, scale = 1.025) {
    const geometry = new THREE.SphereGeometry(radius * scale, 64, 64);

    const vertexShader = `
      varying vec3 vNormal;
      varying vec3 vWorldPosition;
      varying vec3 vWorldNormal;

      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `;

    const fragmentShader = `
      varying vec3 vNormal;
      varying vec3 vWorldPosition;
      varying vec3 vWorldNormal;

      uniform vec3 sunDirection;

      void main() {
        vec3 normal = normalize(vWorldNormal);
        vec3 viewDir = normalize(cameraPosition - vWorldPosition);
        vec3 lightDir = normalize(sunDirection);

        // Limb / rim atmospheric scattering
        float rim = 1.0 - max(0.0, dot(normal, viewDir));
        float intensity = pow(rim, 3.6);

        // Sunlit atmosphere factor (fades to 0 on dark side)
        float sunFactor = smoothstep(-0.15, 0.35, dot(normal, lightDir));

        // Rayleigh sky blue color gradient
        vec3 skyBlue = vec3(0.22, 0.65, 1.0);
        vec3 sunsetColor = vec3(1.0, 0.5, 0.2);

        float sunsetFactor = max(0.0, 1.0 - abs(dot(normal, lightDir) * 3.5));
        vec3 atmosColor = mix(skyBlue, sunsetColor, sunsetFactor * 0.45);

        gl_FragColor = vec4(atmosColor, intensity * sunFactor * 0.9);
      }
    `;

    this._material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        sunDirection: { value: new THREE.Vector3(350, 180, 250).normalize() }
      },
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false
    });

    this._mesh = new THREE.Mesh(geometry, this._material);
    this._mesh.name = 'AtmosphereGlowShell';
  }

  public get mesh(): THREE.Mesh {
    return this._mesh;
  }

  public setSunDirection(direction: THREE.Vector3): void {
    this._material.uniforms.sunDirection.value.copy(direction).normalize();
  }

  public update(_delta: number, _time: number): void {
    // Atmosphere shader updates if needed
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._mesh);
  }
}

