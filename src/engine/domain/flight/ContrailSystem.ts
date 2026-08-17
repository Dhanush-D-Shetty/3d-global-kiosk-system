import * as THREE from 'three';
import { AircraftFlight, FlightPhase } from './AircraftFlight';

interface ParticleTrailPoint {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  opacity: number;
  color: THREE.Color;
}

export class ContrailSystem {
  private _group = new THREE.Group();
  private _pointsMesh: THREE.Points;
  private _positions: Float32Array;
  private _colors: Float32Array;
  private _sizes: Float32Array;
  private _opacities: Float32Array;

  private _maxParticles = 6000;
  private _particlePool: ParticleTrailPoint[] = [];
  private _activeCount = 0;
  private _emitTimer = 0;

  constructor(maxParticles = 6000) {
    this._maxParticles = maxParticles;
    this._group.name = 'ContrailParticleSystemGroup';

    // Buffer geometry attributes
    const geometry = new THREE.BufferGeometry();
    this._positions = new Float32Array(this._maxParticles * 3);
    this._colors = new Float32Array(this._maxParticles * 3);
    this._sizes = new Float32Array(this._maxParticles);
    this._opacities = new Float32Array(this._maxParticles);

    geometry.setAttribute('position', new THREE.BufferAttribute(this._positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('color', new THREE.BufferAttribute(this._colors, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('size', new THREE.BufferAttribute(this._sizes, 1).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('opacity', new THREE.BufferAttribute(this._opacities, 1).setUsage(THREE.DynamicDrawUsage));

    // Pre-allocate particle objects pool
    for (let i = 0; i < this._maxParticles; i++) {
      this._particlePool.push({
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        size: 1,
        opacity: 1,
        color: new THREE.Color()
      });
    }

    // Custom ShaderMaterial for variable sized & faded contrail particles
    const shaderMaterial = new THREE.ShaderMaterial({
      uniforms: {
        pointTexture: { value: this._createParticleTexture() }
      },
      vertexShader: `
        attribute float size;
        attribute float opacity;
        attribute vec3 color;
        varying vec3 vColor;
        varying float vOpacity;

        void main() {
          vColor = color;
          vOpacity = opacity;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * (250.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D pointTexture;
        varying vec3 vColor;
        varying float vOpacity;

        void main() {
          vec4 texColor = texture2D(pointTexture, gl_PointCoord);
          gl_FragColor = vec4(vColor, vOpacity * texColor.a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this._pointsMesh = new THREE.Points(geometry, shaderMaterial);
    this._pointsMesh.frustumCulled = false;
    this._group.add(this._pointsMesh);
  }

  private _createParticleTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
      grad.addColorStop(0.4, 'rgba(224, 242, 254, 0.7)');
      grad.addColorStop(0.8, 'rgba(186, 230, 253, 0.2)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }

  public get group(): THREE.Group {
    return this._group;
  }

  public update(flights: AircraftFlight[], activeCount: number, delta: number): void {
    this._emitTimer += delta;

    // 1. Emit new contrail and thrust particles for active flights
    if (this._emitTimer >= 0.035) {
      this._emitTimer = 0;

      const engineLeftOffset = new THREE.Vector3(-0.9, -0.28, -0.4);
      const engineRightOffset = new THREE.Vector3(0.9, -0.28, -0.4);
      const tempPos = new THREE.Vector3();

      for (let i = 0; i < activeCount; i++) {
        const flight = flights[i];
        if (!flight || flight.lodLevel === 2) continue;

        // High Altitude Contrails
        if (flight.isEmittingContrails && Math.random() < 0.6) {
          // Left engine contrail
          tempPos.copy(engineLeftOffset).applyMatrix4(flight.transformMatrix);
          this._spawnParticle(
            tempPos,
            flight.forward.clone().multiplyScalar(-0.8 + (Math.random() - 0.5) * 0.2),
            3.2 + Math.random() * 1.5,
            0.6 + Math.random() * 0.4,
            0.45,
            new THREE.Color(0xe0f2fe)
          );

          // Right engine contrail
          tempPos.copy(engineRightOffset).applyMatrix4(flight.transformMatrix);
          this._spawnParticle(
            tempPos,
            flight.forward.clone().multiplyScalar(-0.8 + (Math.random() - 0.5) * 0.2),
            3.2 + Math.random() * 1.5,
            0.6 + Math.random() * 0.4,
            0.45,
            new THREE.Color(0xe0f2fe)
          );
        }

        // Takeoff Engine Thrust Flares
        if (flight.phase === FlightPhase.TAXI_TAKEOFF && flight.progress > 0.05) {
          tempPos.copy(flight.position).addScaledVector(flight.forward, -1.8);
          this._spawnParticle(
            tempPos,
            flight.forward.clone().multiplyScalar(-2.5),
            0.8 + Math.random() * 0.4,
            1.2 + Math.random() * 0.6,
            0.8,
            new THREE.Color(0xf59e0b) // Amber exhaust flare
          );
        }

        // Landing Touchdown Tire Smoke
        if (flight.phase === FlightPhase.APPROACH_LANDING && flight.progress > 0.97) {
          tempPos.copy(flight.position);
          this._spawnParticle(
            tempPos,
            new THREE.Vector3((Math.random() - 0.5) * 1.2, 0.5, (Math.random() - 0.5) * 1.2),
            1.5,
            1.8,
            0.7,
            new THREE.Color(0x94a3b8) // Tire smoke grey
          );
        }
      }
    }

    // 2. Update existing active particles physics & opacity decay
    let writeIdx = 0;
    const posAttr = this._pointsMesh.geometry.attributes.position as THREE.BufferAttribute;
    const colAttr = this._pointsMesh.geometry.attributes.color as THREE.BufferAttribute;
    const sizeAttr = this._pointsMesh.geometry.attributes.size as THREE.BufferAttribute;
    const opacAttr = this._pointsMesh.geometry.attributes.opacity as THREE.BufferAttribute;

    for (let i = 0; i < this._activeCount; i++) {
      const p = this._particlePool[i];
      p.life += delta;

      if (p.life >= p.maxLife) {
        // Swap expired particle with last active particle
        this._particlePool[i] = this._particlePool[this._activeCount - 1];
        this._particlePool[this._activeCount - 1] = p;
        this._activeCount--;
        i--;
        continue;
      }

      // Physics motion: slow expansion and velocity drift
      p.position.addScaledVector(p.velocity, delta);
      p.size += delta * 0.8; // Expand trail width
      const progress = p.life / p.maxLife;
      p.opacity = p.opacity * (1.0 - progress);

      // Write to Float32Arrays
      const i3 = writeIdx * 3;
      this._positions[i3] = p.position.x;
      this._positions[i3 + 1] = p.position.y;
      this._positions[i3 + 2] = p.position.z;

      this._colors[i3] = p.color.r;
      this._colors[i3 + 1] = p.color.g;
      this._colors[i3 + 2] = p.color.b;

      this._sizes[writeIdx] = p.size;
      this._opacities[writeIdx] = p.opacity;

      writeIdx++;
    }

    // Zero out remainder of attributes buffer
    for (let i = writeIdx; i < this._maxParticles; i++) {
      this._sizes[i] = 0;
      this._opacities[i] = 0;
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    opacAttr.needsUpdate = true;

    this._pointsMesh.geometry.setDrawRange(0, writeIdx);
  }

  private _spawnParticle(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    maxLife: number,
    size: number,
    opacity: number,
    color: THREE.Color
  ): void {
    if (this._activeCount >= this._maxParticles) return;

    const p = this._particlePool[this._activeCount];
    p.position.copy(pos);
    p.velocity.copy(vel);
    p.life = 0;
    p.maxLife = maxLife;
    p.size = size;
    p.opacity = opacity;
    p.color.copy(color);

    this._activeCount++;
  }

  public dispose(): void {
    if (this._pointsMesh.geometry) this._pointsMesh.geometry.dispose();
    if (Array.isArray(this._pointsMesh.material)) {
      this._pointsMesh.material.forEach((m) => m.dispose());
    } else {
      this._pointsMesh.material.dispose();
    }
    this._group.clear();
  }
}
