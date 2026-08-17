import * as THREE from 'three';
import { MemoryDisposer } from '../../engine/utils/MemoryDisposer';
import { EarthTextureGenerator, EarthTextures } from '../utils/EarthTextureGenerator';

export class Earth {
  private _mesh: THREE.Mesh;
  private _material: THREE.ShaderMaterial;
  private _textures: EarthTextures;
  private _rotationSpeed = 0.015;

  constructor(radius = 100) {
    const geometry = new THREE.SphereGeometry(radius, 64, 64);

    // Procedurally generated high-detail earth material
    this._textures = EarthTextureGenerator.generateAll(2048, 1024);

    this._material = new THREE.ShaderMaterial({
      uniforms: {
        dayTexture: { value: this._textures.dayMap },
        nightTexture: { value: this._textures.nightMap },
        specularTexture: { value: this._textures.specularMap },
        bumpTexture: { value: this._textures.bumpMap },
        cloudsMap: { value: this._textures.cloudsMap },
        sunDirection: { value: new THREE.Vector3(350, 180, 250).normalize() },
        bumpScale: { value: 0.6 },
        time: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPosition;
        varying vec3 vWorldNormal;

        uniform sampler2D bumpTexture;
        uniform float bumpScale;

        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          
          float bump = texture2D(bumpTexture, uv).r;
          vec3 displacedPosition = position + normal * (bump * bumpScale);
          
          vec4 worldPos = modelMatrix * vec4(displacedPosition, 1.0);
          vWorldPosition = worldPos.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPosition;
        varying vec3 vWorldNormal;

        uniform sampler2D dayTexture;
        uniform sampler2D nightTexture;
        uniform sampler2D specularTexture;
        uniform sampler2D cloudsMap;
        uniform vec3 sunDirection;
        uniform float time;

        void main() {
          vec3 normal = normalize(vWorldNormal);
          vec3 lightDir = normalize(sunDirection);
          vec3 viewDir = normalize(cameraPosition - vWorldPosition);

          // Sunlight orientation
          float NdotL = dot(normal, lightDir);
          
          // Day / Night transition curve (terminator line)
          float dayMix = smoothstep(-0.20, 0.20, NdotL);
          float nightMix = 1.0 - dayMix;

          // Sample surface textures
          vec4 dayColor = texture2D(dayTexture, vUv);
          vec4 nightColor = texture2D(nightTexture, vUv);
          float specMask = texture2D(specularTexture, vUv).r;

          // Dynamic Cloud Shadow Projection
          vec2 cloudUv = vUv + vec2(time * 0.002, 0.0);
          vec2 shadowUv = cloudUv - vec2(lightDir.x, lightDir.z) * 0.008;
          float cloudShadowAlpha = texture2D(cloudsMap, shadowUv).a;
          float cloudShadow = 1.0 - (cloudShadowAlpha * 0.5 * max(0.0, NdotL));

          // Day diffuse lighting with Cloud Shadows cast onto land/water
          float diffuse = max(0.0, NdotL) * 0.88 + 0.12;
          vec3 dayLit = dayColor.rgb * diffuse * cloudShadow;

          // Ocean specular highlight (Sun glint on water)
          vec3 halfVector = normalize(lightDir + viewDir);
          float NdotH = max(0.0, dot(normal, halfVector));
          float specular = pow(NdotH, 64.0) * specMask * max(0.0, NdotL) * cloudShadow;
          vec3 specColor = vec3(1.0, 0.95, 0.8) * specular * 0.8;

          // Subtle night-side ambient lighting so dark land and ocean silhouettes stay visible
          vec3 nightAmbient = mix(
            vec3(0.008, 0.018, 0.04),
            vec3(0.015, 0.025, 0.035),
            step(0.1, 1.0 - specMask)
          );

          // Dynamic pulsating night city lights
          float cityTwinkle = sin(time * 3.0 + vUv.x * 120.0 + vUv.y * 120.0) * 0.12 + 0.88;
          vec3 nightCity = nightColor.rgb * nightMix * 2.2 * cityTwinkle;
          vec3 nightLit = nightAmbient + nightCity;

          // Subtle warm orange sunset glow along terminator line
          float terminator = smoothstep(0.0, 0.25, 0.25 - abs(NdotL));
          vec3 sunsetGlow = vec3(1.0, 0.45, 0.15) * terminator * 0.15 * dayColor.r;

          vec3 finalColor = mix(nightLit, dayLit + specColor, dayMix) + sunsetGlow;

          gl_FragColor = vec4(finalColor, 1.0);
        }
      `
    });

    this._mesh = new THREE.Mesh(geometry, this._material);
    this._mesh.name = 'EarthGlobeMesh';
    this._mesh.castShadow = true;
    this._mesh.receiveShadow = true;
  }

  public get mesh(): THREE.Mesh {
    return this._mesh;
  }

  public get textures(): EarthTextures {
    return this._textures;
  }

  public setSunDirection(direction: THREE.Vector3): void {
    this._material.uniforms.sunDirection.value.copy(direction).normalize();
  }

  public update(_delta: number, time: number): void {
    this._material.uniforms.time.value = time;
    this._mesh.rotation.y = time * this._rotationSpeed;
  }

  public dispose(): void {
    this._textures.dayMap.dispose();
    this._textures.nightMap.dispose();
    this._textures.specularMap.dispose();
    this._textures.bumpMap.dispose();
    this._textures.cloudsMap.dispose();
    MemoryDisposer.disposeObject(this._mesh);
  }
}
