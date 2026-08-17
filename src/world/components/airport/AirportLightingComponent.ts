import * as THREE from 'three';
import { MemoryDisposer } from '../../../engine/utils/MemoryDisposer';

export class AirportLightingComponent {
  private _group = new THREE.Group();
  private _beaconRotator = new THREE.Group();

  constructor() {
    this._group.name = 'AirportLightingComponent';
    this._buildLightingRigs();
  }

  public get group(): THREE.Group {
    return this._group;
  }

  private _buildLightingRigs(): void {
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 });
    const floodlightGlowMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });

    // 1. Apron High-Mast LED Floodlight Towers
    const mastPositions = [
      { x: 19, z: -38 },
      { x: 19, z: -18 },
      { x: 19, z: 18 },
      { x: 19, z: 38 }
    ];

    const mastGeo = new THREE.CylinderGeometry(0.25, 0.45, 13.5, 10);
    const fixtureGeo = new THREE.BoxGeometry(2.8, 0.5, 0.9);

    mastPositions.forEach((pos) => {
      const mastGroup = new THREE.Group();

      const mast = new THREE.Mesh(mastGeo, metalMat);
      mast.position.set(pos.x, 6.75, pos.z);
      mastGroup.add(mast);

      const fixture = new THREE.Mesh(fixtureGeo, floodlightGlowMat);
      fixture.position.set(pos.x - 0.6, 13.5, pos.z);
      fixture.rotation.z = -0.35; // Angled down at aircraft stands
      mastGroup.add(fixture);

      this._group.add(mastGroup);
    });

    // 2. Rotating Dual-Beam Aerodrome Beacon Light (Green / White on tower)
    const beamGeo = new THREE.ConeGeometry(3.0, 18, 10);
    beamGeo.rotateX(Math.PI / 2);

    const greenBeam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending }));
    greenBeam.position.set(0, 0, 9.0);
    this._beaconRotator.add(greenBeam);

    const whiteBeam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending }));
    whiteBeam.position.set(0, 0, -9.0);
    whiteBeam.rotation.y = Math.PI;
    this._beaconRotator.add(whiteBeam);

    this._beaconRotator.position.set(40, 31.0, -32);
    this._group.add(this._beaconRotator);
  }

  public update(_delta: number, time: number): void {
    // Rotate Dual Green/White Light Beams 360 degrees
    this._beaconRotator.rotation.y = time * 3.2;
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
