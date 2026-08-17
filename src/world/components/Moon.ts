import * as THREE from 'three';
import { MemoryDisposer } from '../../engine/utils/MemoryDisposer';

export class Moon {
  private _group = new THREE.Group();
  private _mesh: THREE.Mesh;
  private _orbitRadius: number;
  private _orbitSpeed = 0.05;

  constructor(orbitRadius = 280, moonRadius = 20) {
    this._orbitRadius = orbitRadius;
    this._group.name = 'MoonOrbitGroup';

    const geometry = new THREE.SphereGeometry(moonRadius, 32, 32);
    const material = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.9,
      metalness: 0.1
    });

    this._mesh = new THREE.Mesh(geometry, material);
    this._mesh.name = 'MoonMesh';
    this._mesh.castShadow = true;
    this._mesh.receiveShadow = true;
    this._mesh.position.set(this._orbitRadius, 0, 0);

    this._group.add(this._mesh);
  }

  public get group(): THREE.Group {
    return this._group;
  }

  public get mesh(): THREE.Mesh {
    return this._mesh;
  }

  public update(_delta: number, time: number): void {
    // Rotate moon around earth center
    const angle = time * this._orbitSpeed;
    this._mesh.position.x = Math.cos(angle) * this._orbitRadius;
    this._mesh.position.z = Math.sin(angle) * this._orbitRadius;

    // Tidal locking self rotation
    this._mesh.rotation.y = angle;
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
