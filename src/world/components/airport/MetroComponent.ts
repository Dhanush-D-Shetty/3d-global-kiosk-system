import * as THREE from 'three';
import { MemoryDisposer } from '../../../engine/utils/MemoryDisposer';

export class MetroComponent {
  private _group = new THREE.Group();
  private _trainMesh: THREE.Group;
  private _trainProgress = 0;
  private _trainSpeed = 0.22;

  constructor() {
    this._group.name = 'AirportMetroComponent';
    this._trainMesh = new THREE.Group();
    this._buildMetroTrackAndStation();
    this._buildTrainShuttle();
  }

  public get group(): THREE.Group {
    return this._group;
  }

  private _buildMetroTrackAndStation(): void {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6 });
    const trackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.2 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });

    // 1. Elevated Monorail Track Beam
    const trackBeamGeo = new THREE.BoxGeometry(75, 0.7, 3.8);
    const trackBeam = new THREE.Mesh(trackBeamGeo, trackMat);
    trackBeam.position.set(22, 6.2, 38);
    this._group.add(trackBeam);

    // Concrete Support Pylons
    const pylonGeo = new THREE.CylinderGeometry(0.9, 0.9, 6.2, 12);
    for (let x = -12; x <= 56; x += 14) {
      const pylon = new THREE.Mesh(pylonGeo, concreteMat);
      pylon.position.set(x, 3.1, 38);
      this._group.add(pylon);
    }

    // Elevated Glass Station Platform
    const stationGeo = new THREE.BoxGeometry(18, 4.8, 6.5);
    const station = new THREE.Mesh(stationGeo, glassMat);
    station.position.set(22, 7.2, 38);
    this._group.add(station);

    // Connecting Terminal Skybridge Corridor
    const bridgeGeo = new THREE.BoxGeometry(4.5, 2.8, 11);
    const skybridge = new THREE.Mesh(bridgeGeo, glassMat);
    skybridge.position.set(22, 5.8, 29);
    this._group.add(skybridge);
  }

  private _buildTrainShuttle(): void {
    // 3-Car Aerodynamic Bullet APM Shuttle Train
    const trainMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, metalness: 0.8 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.1 });
    const redTailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    for (let c = -1; c <= 1; c++) {
      const carGeo = new THREE.BoxGeometry(5.4, 1.8, 2.4);
      const car = new THREE.Mesh(carGeo, trainMat);
      car.position.set(c * 5.8, 0, 0);
      this._trainMesh.add(car);

      const windowGeo = new THREE.BoxGeometry(5.2, 0.7, 2.42);
      const window = new THREE.Mesh(windowGeo, glassMat);
      window.position.set(c * 5.8, 0.2, 0);
      this._trainMesh.add(window);
    }

    // Train Headlights & Tail Lights
    const lightGeo = new THREE.SphereGeometry(0.2, 8, 8);
    const hl1 = new THREE.Mesh(lightGeo, headlightMat); hl1.position.set(8.8, 0, 0.7); this._trainMesh.add(hl1);
    const hl2 = new THREE.Mesh(lightGeo, headlightMat); hl2.position.set(8.8, 0, -0.7); this._trainMesh.add(hl2);

    const tl1 = new THREE.Mesh(lightGeo, redTailMat); tl1.position.set(-8.8, 0, 0.7); this._trainMesh.add(tl1);
    const tl2 = new THREE.Mesh(lightGeo, redTailMat); tl2.position.set(-8.8, 0, -0.7); this._trainMesh.add(tl2);

    this._trainMesh.position.set(-10, 7.3, 38);
    this._group.add(this._trainMesh);
  }

  public update(delta: number): void {
    this._trainProgress += this._trainSpeed * delta;
    if (this._trainProgress > 1.0) this._trainProgress = 0;

    // Ping-pong transit along rail beam (-10 to 54)
    const pingPong = Math.sin(this._trainProgress * Math.PI);
    const trainX = THREE.MathUtils.lerp(-10, 54, pingPong);
    this._trainMesh.position.x = trainX;
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
