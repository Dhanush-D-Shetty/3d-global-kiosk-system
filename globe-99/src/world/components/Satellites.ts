import * as THREE from 'three';
import { MemoryDisposer } from '../../engine/utils/MemoryDisposer';

interface SatelliteData {
  mesh: THREE.Mesh;
  radius: number;
  speed: number;
  inclination: number;
  angle: number;
}

export class Satellites {
  private _group = new THREE.Group();
  private _satellites: SatelliteData[] = [];

  constructor(count = 12, earthRadius = 100) {
    this._group.name = 'SatellitesGroup';

    const geo = new THREE.BoxGeometry(2, 1, 4);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.9,
      roughness: 0.1
    });

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      const radius = earthRadius + 20 + Math.random() * 40;
      const speed = (0.05 + Math.random() * 0.05) * (Math.random() > 0.5 ? 1 : -1);
      const inclination = (Math.random() - 0.5) * Math.PI * 0.7;
      const angle = Math.random() * Math.PI * 2;

      this._group.add(mesh);
      this._satellites.push({ mesh, radius, speed, inclination, angle });
    }
  }

  public get group(): THREE.Group {
    return this._group;
  }

  public update(delta: number, _time: number): void {
    for (const sat of this._satellites) {
      sat.angle += sat.speed * delta;
      const x = Math.cos(sat.angle) * sat.radius;
      const z = Math.sin(sat.angle) * sat.radius;

      sat.mesh.position.set(
        x * Math.cos(sat.inclination),
        x * Math.sin(sat.inclination),
        z
      );
      sat.mesh.lookAt(0, 0, 0);
    }
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
