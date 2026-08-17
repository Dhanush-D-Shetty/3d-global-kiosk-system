import * as THREE from 'three';
import { MemoryDisposer } from '../../../engine/utils/MemoryDisposer';

export class ControlTowerComponent {
  private _group = new THREE.Group();
  private _radarDish: THREE.Mesh;
  private _beaconLight: THREE.Mesh;

  constructor() {
    this._group.name = 'AirportControlTowerComponent';
    this._radarDish = new THREE.Mesh();
    this._beaconLight = new THREE.Mesh();
    this._buildControlTower();
  }

  public get group(): THREE.Group {
    return this._group;
  }

  private _buildControlTower(): void {
    const shaftMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3, metalness: 0.7 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75, roughness: 0.1 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });

    // 1. Tapered Hyperboloid Concrete Shaft
    const shaftGeo = new THREE.CylinderGeometry(1.8, 3.2, 25, 18);
    const shaft = new THREE.Mesh(shaftGeo, shaftMat);
    shaft.position.set(40, 12.5, -32);
    shaft.castShadow = true;
    this._group.add(shaft);

    // Spiraling Architectural Accent Ribbon
    const spiralGeo = new THREE.TorusGeometry(2.4, 0.25, 8, 32);
    spiralGeo.rotateX(Math.PI / 3);
    const spiralMat = new THREE.MeshBasicMaterial({ color: 0x0284c7 });
    const spiral = new THREE.Mesh(spiralGeo, spiralMat);
    spiral.position.set(40, 14.0, -32);
    this._group.add(spiral);

    // 2. Air Traffic Control Double-Deck Glass Cab
    const cabGeo = new THREE.CylinderGeometry(4.0, 2.6, 4.0, 14);
    const cab = new THREE.Mesh(cabGeo, glassMat);
    cab.position.set(40, 26.5, -32);
    this._group.add(cab);

    // Cantilevered Roof Structure
    const cabRoofGeo = new THREE.CylinderGeometry(4.5, 4.0, 0.9, 14);
    const cabRoof = new THREE.Mesh(cabRoofGeo, darkMat);
    cabRoof.position.set(40, 28.9, -32);
    this._group.add(cabRoof);

    // 3. Rotating Primary Radar Antenna
    const radarGeo = new THREE.BoxGeometry(3.6, 0.5, 0.3);
    const radarMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    this._radarDish = new THREE.Mesh(radarGeo, radarMat);
    this._radarDish.position.set(40, 29.8, -32);
    this._group.add(this._radarDish);

    // 4. Pulsing Red Obstacle Warning Beacon
    const beaconGeo = new THREE.SphereGeometry(0.4, 10, 10);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    this._beaconLight = new THREE.Mesh(beaconGeo, beaconMat);
    this._beaconLight.position.set(40, 30.6, -32);
    this._group.add(this._beaconLight);
  }

  public update(_delta: number, time: number): void {
    // Rotate Primary Radar Dish
    this._radarDish.rotation.y = time * 2.8;

    // Pulse Red Hazard Beacon
    const pulse = (Math.sin(time * 8.0) + 1.0) * 0.5;
    this._beaconLight.scale.set(0.7 + pulse * 0.8, 0.7 + pulse * 0.8, 0.7 + pulse * 0.8);
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
