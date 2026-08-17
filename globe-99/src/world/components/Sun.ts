import * as THREE from 'three';
import { MemoryDisposer } from '../../engine/utils/MemoryDisposer';

export class Sun {
  private _group = new THREE.Group();
  private _sunMesh: THREE.Mesh;
  private _coronaMesh: THREE.Mesh;
  private _sunLight: THREE.DirectionalLight;
  private _sunMaterial: THREE.ShaderMaterial;
  private _coronaMaterial: THREE.ShaderMaterial;

  constructor(position = new THREE.Vector3(350, 180, 250)) {
    this._group.name = 'SunSystemGroup';

    // 1. Directional Sun Light
    this._sunLight = new THREE.DirectionalLight(0xfffaed, 1.5);
    this._sunLight.position.copy(position);
    this._sunLight.castShadow = true;
    this._sunLight.shadow.mapSize.width = 2048;
    this._sunLight.shadow.mapSize.height = 2048;

    // 2. Visual Sun Sphere Shader (Solar Surface Plasma Convection)
    const sunGeometry = new THREE.SphereGeometry(28, 64, 64);

    const sunVertexShader = `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPosition;

      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `;

    const sunFragmentShader = `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPosition;

      uniform float time;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                       mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                       mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.0;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 normal = normalize(vNormal);
        vec3 p = normalize(vWorldPosition) * 4.0;

        // Swirling plasma convection cells & solar flares
        float n1 = fbm(p + vec3(0.0, time * 0.25, time * 0.15));
        float n2 = fbm(p * 2.5 - vec3(time * 0.3, 0.0, time * 0.2));
        float plasma = n1 * 0.6 + n2 * 0.4;

        vec3 coreColor = vec3(1.0, 0.98, 0.92);
        vec3 goldColor = vec3(1.0, 0.68, 0.12);
        vec3 crimsonColor = vec3(0.92, 0.22, 0.05);

        vec3 sunColor = mix(crimsonColor, goldColor, plasma * 1.4);
        sunColor = mix(sunColor, coreColor, pow(plasma, 2.5) * 1.2);

        float viewDot = abs(dot(normal, vec3(0.0, 0.0, 1.0)));
        float edgeGlow = pow(1.0 - viewDot, 2.5);
        sunColor += crimsonColor * edgeGlow * 1.5;

        gl_FragColor = vec4(sunColor * 1.6, 1.0);
      }
    `;

    this._sunMaterial = new THREE.ShaderMaterial({
      vertexShader: sunVertexShader,
      fragmentShader: sunFragmentShader,
      uniforms: {
        time: { value: 0 }
      }
    });

    this._sunMesh = new THREE.Mesh(sunGeometry, this._sunMaterial);
    this._sunMesh.position.copy(position);

    // 3. Solar Corona Lens Halo Shell
    const coronaGeo = new THREE.SphereGeometry(45, 32, 32);

    const coronaVertexShader = `
      varying vec3 vNormal;
      varying vec3 vWorldPosition;

      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `;

    const coronaFragmentShader = `
      varying vec3 vNormal;
      varying vec3 vWorldPosition;

      uniform float time;

      void main() {
        vec3 normal = normalize(vNormal);
        vec3 pos = normalize(vWorldPosition);

        float rayNoise = sin(pos.x * 18.0 + pos.y * 18.0 + time * 1.5) * cos(pos.z * 22.0 - time * 2.0);
        float rim = pow(1.0 - max(0.0, abs(dot(normal, vec3(0.0, 0.0, 1.0)))), 2.2);

        vec3 coronaColor = vec3(1.0, 0.72, 0.2);
        float alpha = rim * (0.6 + rayNoise * 0.4);

        gl_FragColor = vec4(coronaColor * 1.8, alpha * 0.85);
      }
    `;

    this._coronaMaterial = new THREE.ShaderMaterial({
      vertexShader: coronaVertexShader,
      fragmentShader: coronaFragmentShader,
      uniforms: {
        time: { value: 0 }
      },
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false
    });

    this._coronaMesh = new THREE.Mesh(coronaGeo, this._coronaMaterial);
    this._sunMesh.add(this._coronaMesh);

    this._group.add(this._sunLight);
    this._group.add(this._sunMesh);
  }

  public get group(): THREE.Group {
    return this._group;
  }

  public get light(): THREE.DirectionalLight {
    return this._sunLight;
  }

  public update(_delta: number, time: number): void {
    this._sunMaterial.uniforms.time.value = time;
    this._coronaMaterial.uniforms.time.value = time;
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
