import * as THREE from 'three';
import { MemoryDisposer } from '../../../engine/utils/MemoryDisposer';

export class RoadsComponent {
  private _group = new THREE.Group();

  constructor() {
    this._group.name = 'AirportRoadsComponent';
    this._buildRoads();
  }

  public get group(): THREE.Group {
    return this._group;
  }

  private _buildRoads(): void {
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.85
    });

    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });

    // 1. Departure Viaduct Ramp Road (Elevated Deck)
    const viaductGeo = new THREE.BoxGeometry(48, 0.4, 9);
    const viaductRoad = new THREE.Mesh(viaductGeo, roadMat);
    viaductRoad.position.set(22, 3.6, 17.5);
    this._group.add(viaductRoad);

    // Concrete Support Pillars
    const pillarGeo = new THREE.CylinderGeometry(0.7, 0.7, 3.6, 10);
    for (let x = 4; x <= 40; x += 9) {
      const p1 = new THREE.Mesh(pillarGeo, concreteMat);
      p1.position.set(x, 1.8, 14);
      this._group.add(p1);

      const p2 = new THREE.Mesh(pillarGeo, concreteMat);
      p2.position.set(x, 1.8, 21);
      this._group.add(p2);
    }

    // 2. Arrivals Highway Loop (Ground Level)
    const loopGeo = new THREE.PlaneGeometry(60, 11);
    loopGeo.rotateX(-Math.PI / 2);
    const loopRoad = new THREE.Mesh(loopGeo, roadMat);
    loopRoad.position.set(22, 0.06, 28);
    this._group.add(loopRoad);

    // White Lane Dividers & Pedestrian Crosswalk Stripes
    for (let x = -5; x <= 48; x += 6) {
      const stripeGeo = new THREE.PlaneGeometry(3.2, 0.3);
      stripeGeo.rotateX(-Math.PI / 2);
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.position.set(x, 0.08, 28);
      this._group.add(stripe);
    }
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
