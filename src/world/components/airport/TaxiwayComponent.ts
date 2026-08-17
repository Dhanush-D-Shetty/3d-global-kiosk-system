import * as THREE from 'three';
import { MemoryDisposer } from '../../../engine/utils/MemoryDisposer';

export class TaxiwayComponent {
  private _group = new THREE.Group();

  constructor() {
    this._group.name = 'AirportTaxiwayComponent';
    this._buildTaxiways();
  }

  public get group(): THREE.Group {
    return this._group;
  }

  private _buildTaxiways(): void {
    const taxiwayMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.8,
      metalness: 0.2
    });

    // ---------------------------------------------------------
    // 1. Main Parallel Taxiway Alpha & Bravo
    // ---------------------------------------------------------
    const taxiAlphaGeo = new THREE.PlaneGeometry(10, 100);
    taxiAlphaGeo.rotateX(-Math.PI / 2);
    const taxiAlpha = new THREE.Mesh(taxiAlphaGeo, taxiwayMat);
    taxiAlpha.position.set(-6, 0.08, 0);
    taxiAlpha.receiveShadow = true;
    this._group.add(taxiAlpha);

    const taxiBravoGeo = new THREE.PlaneGeometry(8, 80);
    taxiBravoGeo.rotateX(-Math.PI / 2);
    const taxiBravo = new THREE.Mesh(taxiBravoGeo, taxiwayMat);
    taxiBravo.position.set(4, 0.08, 0);
    taxiBravo.receiveShadow = true;
    this._group.add(taxiBravo);

    // High-Speed Rapid Exit Taxiways (Connecting Runway to Taxiway Alpha)
    const exit1Geo = new THREE.PlaneGeometry(7, 22);
    exit1Geo.rotateX(-Math.PI / 2);

    const exit1 = new THREE.Mesh(exit1Geo, taxiwayMat);
    exit1.position.set(-14, 0.08, -30);
    exit1.rotation.y = Math.PI / 6;
    this._group.add(exit1);

    const exit2 = new THREE.Mesh(exit1Geo, taxiwayMat);
    exit2.position.set(-14, 0.08, 30);
    exit2.rotation.y = -Math.PI / 6;
    this._group.add(exit2);

    // ---------------------------------------------------------
    // 2. Yellow Guidance Centerline Markings & Hold-Short Lines
    // ---------------------------------------------------------
    const yellowMat = new THREE.MeshBasicMaterial({ color: 0xeab308 });

    // Centerline Yellow Striping on Taxiway Alpha
    const centerGeo = new THREE.PlaneGeometry(0.35, 98);
    centerGeo.rotateX(-Math.PI / 2);
    const centerLine = new THREE.Mesh(centerGeo, yellowMat);
    centerLine.position.set(-6, 0.09, 0);
    this._group.add(centerLine);

    // Double Hold-Short Lines (Double Solid + Double Dashed lines at runway holding point)
    for (let offset = -0.6; offset <= 0.6; offset += 0.4) {
      const holdGeo = new THREE.PlaneGeometry(0.25, 9.5);
      holdGeo.rotateX(-Math.PI / 2);
      const holdLine = new THREE.Mesh(holdGeo, yellowMat);
      holdLine.position.set(-12 + offset, 0.09, 0);
      holdLine.rotation.y = Math.PI / 2;
      this._group.add(holdLine);
    }

    // ---------------------------------------------------------
    // 3. Illuminated Taxiway Location & Direction Signboards
    // ---------------------------------------------------------
    const signLocations = [
      { text: 'A', x: -11.5, z: -35, rot: 0 },
      { text: 'C1', x: -11.5, z: -28, rot: Math.PI / 6 },
      { text: 'HOLD 09L', x: -12.5, z: 0, rot: Math.PI / 2 },
      { text: 'A', x: -11.5, z: 35, rot: 0 }
    ];

    const signBoardMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const signBoxGeo = new THREE.BoxGeometry(1.4, 0.6, 0.4);

    signLocations.forEach((loc) => {
      const signMesh = new THREE.Mesh(signBoxGeo, signBoardMat);
      signMesh.position.set(loc.x, 0.35, loc.z);
      signMesh.rotation.y = loc.rot;
      this._group.add(signMesh);
    });

    // ---------------------------------------------------------
    // 4. Blue Edge Lights & Green Centerline In-Pavement Lights
    // ---------------------------------------------------------
    const blueLightMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const greenLightMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const sphereGeo = new THREE.SphereGeometry(0.15, 8, 8);

    for (let z = -45; z <= 45; z += 6) {
      // Blue Edge Lights
      const bLeft = new THREE.Mesh(sphereGeo, blueLightMat);
      bLeft.position.set(-11.1, 0.2, z);
      this._group.add(bLeft);

      const bRight = new THREE.Mesh(sphereGeo, blueLightMat);
      bRight.position.set(-0.9, 0.2, z);
      this._group.add(bRight);

      // Green In-Pavement Centerline Lights
      const gCenter = new THREE.Mesh(sphereGeo, greenLightMat);
      gCenter.position.set(-6, 0.15, z);
      this._group.add(gCenter);
    }
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
