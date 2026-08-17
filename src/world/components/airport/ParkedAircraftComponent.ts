import * as THREE from 'three';
import { MemoryDisposer } from '../../../engine/utils/MemoryDisposer';

export class ParkedAircraftComponent {
  private _group = new THREE.Group();
  private _turbofans: THREE.Mesh[] = [];

  constructor() {
    this._group.name = 'AirportParkedAircraftComponent';
    this._buildParkedJets();
  }

  public get group(): THREE.Group {
    return this._group;
  }

  private _createAirlinerMesh(): THREE.Group {
    const planeGroup = new THREE.Group();

    // Fuselage Body
    const fuselageGeo = new THREE.CylinderGeometry(0.65, 0.75, 6.0, 16);
    fuselageGeo.rotateX(Math.PI / 2);
    const fuselageMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.75 });
    const fuselage = new THREE.Mesh(fuselageGeo, fuselageMat);
    fuselage.castShadow = true;
    planeGroup.add(fuselage);

    // Nose Radome Cone
    const noseGeo = new THREE.ConeGeometry(0.65, 1.6, 16);
    noseGeo.rotateX(Math.PI / 2);
    const nose = new THREE.Mesh(noseGeo, fuselageMat);
    nose.position.set(0, 0, 3.8);
    planeGroup.add(nose);

    // Cockpit Windshield (Dark Tinted Glass)
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
    const glassGeo = new THREE.BoxGeometry(0.9, 0.45, 0.8);
    const windshield = new THREE.Mesh(glassGeo, glassMat);
    windshield.position.set(0, 0.35, 3.4);
    planeGroup.add(windshield);

    // Swept Main Wings & Winglets
    const wingGeo = new THREE.BoxGeometry(9.5, 0.12, 1.8);
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.6 });
    const wings = new THREE.Mesh(wingGeo, wingMat);
    wings.position.set(0, 0, 0.2);
    planeGroup.add(wings);

    // Winglets (Left & Right upturned tips)
    const wingletGeo = new THREE.BoxGeometry(0.1, 0.9, 0.6);
    const wLeft = new THREE.Mesh(wingletGeo, wingMat); wLeft.position.set(-4.75, 0.45, 0.2); planeGroup.add(wLeft);
    const wRight = new THREE.Mesh(wingletGeo, wingMat); wRight.position.set(4.75, 0.45, 0.2); planeGroup.add(wRight);

    // Vertical Tail Fin & Livery Stripe
    const tailGeo = new THREE.BoxGeometry(0.12, 2.2, 1.6);
    const liveryMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 });
    const tail = new THREE.Mesh(tailGeo, liveryMat);
    tail.position.set(0, 1.4, -2.8);
    planeGroup.add(tail);

    // Horizontal Tail Stabilizers
    const stabGeo = new THREE.BoxGeometry(3.6, 0.1, 1.0);
    const stab = new THREE.Mesh(stabGeo, wingMat);
    stab.position.set(0, 0.3, -3.0);
    planeGroup.add(stab);

    // Twin High-Bypass Turbofan Engine Cowlings & Fan Blades
    const engineMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.2 });
    const fanMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    for (let side = -1; side <= 1; side += 2) {
      if (side === 0) continue;
      const engGroup = new THREE.Group();

      const cowlGeo = new THREE.CylinderGeometry(0.4, 0.4, 1.3, 14);
      cowlGeo.rotateX(Math.PI / 2);
      const cowl = new THREE.Mesh(cowlGeo, engineMat);
      engGroup.add(cowl);

      const fanGeo = new THREE.CircleGeometry(0.35, 12);
      const fan = new THREE.Mesh(fanGeo, fanMat);
      fan.position.set(0, 0, 0.66);
      engGroup.add(fan);
      this._turbofans.push(fan);

      engGroup.position.set(side * 2.4, -0.5, 0.5);
      planeGroup.add(engGroup);
    }

    // Navigation Lights (Red Starboard, Green Port, Pulsing Red Beacon)
    const redLight = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    redLight.position.set(-4.8, 0.45, 0.2); planeGroup.add(redLight);

    const greenLight = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    greenLight.position.set(4.8, 0.45, 0.2); planeGroup.add(greenLight);

    return planeGroup;
  }

  private _buildParkedJets(): void {
    // Gate Stand Placement Positions
    const stands = [
      { x: -4.0, y: 1.8, z: -38, rot: Math.PI / 3.8 + Math.PI },
      { x: -4.0, y: 1.8, z: -28, rot: Math.PI / 3.8 + Math.PI },
      { x: -4.0, y: 1.8, z: 28,  rot: -Math.PI / 3.8 + Math.PI },
      { x: -4.0, y: 1.8, z: 38,  rot: -Math.PI / 3.8 + Math.PI }
    ];

    stands.forEach((stand, idx) => {
      const jet = this._createAirlinerMesh();
      jet.name = `ParkedJet_Gate_${idx + 1}`;
      jet.position.set(stand.x, stand.y, stand.z);
      jet.rotation.y = stand.rot;
      this._group.add(jet);
    });
  }

  public update(delta: number): void {
    // Slowly rotate turbofan blades on idle aircraft
    this._turbofans.forEach((fan) => {
      fan.rotation.z += delta * 4.0;
    });
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
