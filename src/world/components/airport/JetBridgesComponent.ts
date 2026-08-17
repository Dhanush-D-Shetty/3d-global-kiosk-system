import * as THREE from 'three';
import { MemoryDisposer } from '../../../engine/utils/MemoryDisposer';

export class JetBridgesComponent {
  private _group = new THREE.Group();

  constructor() {
    this._group.name = 'AirportJetBridgesComponent';
    this._buildJetBridges();
  }

  public get group(): THREE.Group {
    return this._group;
  }

  private _buildJetBridges(): void {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.75,
      metalness: 0.85,
      roughness: 0.15
    });

    const metalMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.8,
      roughness: 0.3
    });

    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.8
    });

    const rotundaGeo = new THREE.CylinderGeometry(1.4, 1.4, 2.8, 14);
    const bridgeCorridorGeo = new THREE.BoxGeometry(8.5, 2.4, 2.4);
    const cabGeo = new THREE.BoxGeometry(2.8, 2.6, 3.0);
    const wheelsGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 10);
    wheelsGeo.rotateZ(Math.PI / 2);

    // Gate Stands along North & South Concourses (Gates A1-A3 & B1-B3)
    const gatePositions = [
      { x: 5.2, y: 2.7, z: -38, rot: Math.PI / 3.8 },
      { x: 5.2, y: 2.7, z: -28, rot: Math.PI / 3.8 },
      { x: 5.2, y: 2.7, z: -18, rot: Math.PI / 3.8 },
      { x: 5.2, y: 2.7, z: 18,  rot: -Math.PI / 3.8 },
      { x: 5.2, y: 2.7, z: 28,  rot: -Math.PI / 3.8 },
      { x: 5.2, y: 2.7, z: 38,  rot: -Math.PI / 3.8 }
    ];

    gatePositions.forEach((gate, idx) => {
      const gateGroup = new THREE.Group();
      gateGroup.name = `JetBridge_Gate_${idx + 1}`;

      // 1. Apron Rotunda Support Column
      const rotunda = new THREE.Mesh(rotundaGeo, metalMat);
      rotunda.position.set(0, 0, 0);
      gateGroup.add(rotunda);

      // 2. Telescopic Glass Corridor
      const corridor = new THREE.Mesh(bridgeCorridorGeo, glassMat);
      corridor.position.set(-4.2, 0, 0);
      gateGroup.add(corridor);

      // 3. Aircraft Cabin Interface Head (Bellows)
      const cab = new THREE.Mesh(cabGeo, darkMat);
      cab.position.set(-8.4, -0.2, 0);
      gateGroup.add(cab);

      // Support Wheel Bogie
      const wLeft = new THREE.Mesh(wheelsGeo, darkMat); wLeft.position.set(-5.5, -1.3, 1.0); gateGroup.add(wLeft);
      const wRight = new THREE.Mesh(wheelsGeo, darkMat); wRight.position.set(-5.5, -1.3, -1.0); gateGroup.add(wRight);

      gateGroup.position.set(gate.x, gate.y, gate.z);
      gateGroup.rotation.y = gate.rot;
      this._group.add(gateGroup);
    });
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
