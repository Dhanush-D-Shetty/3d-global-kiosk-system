import * as THREE from 'three';
import { MemoryDisposer } from '../../engine/utils/MemoryDisposer';

export class Planets {
  private _group = new THREE.Group();

  // Neighboring Solar System Planets
  private _venus: THREE.Mesh;
  private _mars: THREE.Mesh;
  private _jupiter: THREE.Mesh;
  private _saturn: THREE.Group;
  private _saturnBody: THREE.Mesh;

  private _orbitSpeedVenus = 0.02;
  private _orbitSpeedMars = 0.015;
  private _orbitSpeedJupiter = 0.008;
  private _orbitSpeedSaturn = 0.005;

  constructor() {
    this._group.name = 'SolarSystemPlanetsGroup';

    // ---------------------------------------------------------
    // 1. VENUS (Veiled Golden Planet)
    // ---------------------------------------------------------
    const venusGeo = new THREE.SphereGeometry(12, 32, 32);
    const venusMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.45,
      metalness: 0.1,
      emissive: 0xd97706,
      emissiveIntensity: 0.15
    });
    this._venus = new THREE.Mesh(venusGeo, venusMat);
    this._venus.name = 'PlanetVenus';
    this._venus.position.set(-480, 140, -420);
    this._group.add(this._venus);

    // ---------------------------------------------------------
    // 2. MARS (The Red Planet with Polar Cap)
    // ---------------------------------------------------------
    const marsGeo = new THREE.SphereGeometry(9, 32, 32);
    const marsMat = new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.85,
      metalness: 0.2,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.1
    });
    this._mars = new THREE.Mesh(marsGeo, marsMat);
    this._mars.name = 'PlanetMars';
    this._mars.position.set(450, -90, -520);
    this._group.add(this._mars);

    // ---------------------------------------------------------
    // 3. JUPITER (Gas Giant with Banded Atmosphere)
    // ---------------------------------------------------------
    const jupiterGeo = new THREE.SphereGeometry(26, 48, 48);
    const jupiterMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.5,
      metalness: 0.1,
      emissive: 0xb45309,
      emissiveIntensity: 0.08
    });
    this._jupiter = new THREE.Mesh(jupiterGeo, jupiterMat);
    this._jupiter.name = 'PlanetJupiter';
    this._jupiter.position.set(-720, 240, -850);
    this._group.add(this._jupiter);

    // ---------------------------------------------------------
    // 4. SATURN (Majestic Ringed Planet)
    // ---------------------------------------------------------
    this._saturn = new THREE.Group();
    this._saturn.name = 'PlanetSaturnSystem';
    this._saturn.position.set(820, 190, -980);

    const saturnGeo = new THREE.SphereGeometry(20, 32, 32);
    const saturnMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      roughness: 0.6,
      metalness: 0.1
    });
    this._saturnBody = new THREE.Mesh(saturnGeo, saturnMat);
    this._saturnBody.name = 'SaturnBody';

    // Saturn Rings
    const ringGeo = new THREE.RingGeometry(26, 44, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75
    });
    const saturnRings = new THREE.Mesh(ringGeo, ringMat);
    saturnRings.rotation.x = Math.PI / 2.3;

    this._saturn.add(this._saturnBody);
    this._saturn.add(saturnRings);
    this._saturn.rotation.z = THREE.MathUtils.degToRad(26.7); // Saturn axial tilt

    this._group.add(this._saturn);
  }

  public get group(): THREE.Group {
    return this._group;
  }

  public update(_delta: number, time: number): void {
    // Dynamic axial self-rotation of planets
    this._venus.rotation.y = time * this._orbitSpeedVenus;
    this._mars.rotation.y = time * this._orbitSpeedMars;
    this._jupiter.rotation.y = time * this._orbitSpeedJupiter;
    this._saturnBody.rotation.y = time * this._orbitSpeedSaturn;
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
