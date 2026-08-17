import * as THREE from 'three';
import { AircraftFlight } from './AircraftFlight';

export class NavigationLights {
  private _group = new THREE.Group();
  private _lightMesh: THREE.InstancedMesh;
  private _maxAircraft: number;

  // 5 Light points per aircraft: Left Wing (Red), Right Wing (Green), Tail (White Strobe), Beacon (Red Strobe), Landing (Bright White)
  private static LIGHTS_PER_PLANE = 5;

  private _lightOffsets = [
    { pos: new THREE.Vector3(-2.42, 0.18, -0.55), color: new THREE.Color(0xff1111), type: 'PORT' },      // Red wingtip
    { pos: new THREE.Vector3(2.42, 0.18, -0.55),  color: new THREE.Color(0x00ff44), type: 'STARBOARD' }, // Green wingtip
    { pos: new THREE.Vector3(0.0, 1.42, -1.8),    color: new THREE.Color(0xffffff), type: 'STROBE' },    // White tail strobe
    { pos: new THREE.Vector3(0.0, 0.52, 0.0),     color: new THREE.Color(0xff2222), type: 'BEACON' },    // Red beacon pulse
    { pos: new THREE.Vector3(0.0, -0.28, 0.6),    color: new THREE.Color(0x38bdf8), type: 'LANDING' }    // Forward landing beam
  ];

  constructor(maxAircraft = 1000) {
    this._maxAircraft = maxAircraft;
    this._group.name = 'NavigationLightsInstancedGroup';

    // Sphere geometry for luminous light point glows
    const lightGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const lightMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending
    });

    const totalLights = this._maxAircraft * NavigationLights.LIGHTS_PER_PLANE;
    this._lightMesh = new THREE.InstancedMesh(lightGeo, lightMat, totalLights);
    this._lightMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (this._lightMesh.instanceColor) {
      this._lightMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    }
    this._lightMesh.frustumCulled = false;
    this._group.add(this._lightMesh);
  }

  public get group(): THREE.Group {
    return this._group;
  }

  public update(flights: AircraftFlight[], activeCount: number, time: number): void {
    const planeCount = Math.min(activeCount, this._maxAircraft);
    let instanceIdx = 0;

    const strobeFlash = (time * 4.0) % 1.0 < 0.15; // Quick white flash
    const beaconPulse = (Math.sin(time * 6.0) + 1.0) * 0.5; // Smooth red pulse

    const tempVec = new THREE.Vector3();
    const tempMat = new THREE.Matrix4();
    const tempColor = new THREE.Color();

    for (let i = 0; i < planeCount; i++) {
      const flight = flights[i];
      if (!flight || flight.lodLevel === 2) {
        // Hide lights for far LOD or inactive
        for (let l = 0; l < NavigationLights.LIGHTS_PER_PLANE; l++) {
          tempMat.makeScale(0, 0, 0);
          this._lightMesh.setMatrixAt(instanceIdx++, tempMat);
        }
        continue;
      }

      for (let l = 0; l < NavigationLights.LIGHTS_PER_PLANE; l++) {
        const lightSpec = this._lightOffsets[l];

        // Transform local light offset by aircraft world transform matrix
        tempVec.copy(lightSpec.pos);
        tempVec.applyMatrix4(flight.transformMatrix);

        let scale = 1.0;
        tempColor.copy(lightSpec.color);

        if (lightSpec.type === 'STROBE') {
          scale = strobeFlash ? 1.8 : 0.1;
        } else if (lightSpec.type === 'BEACON') {
          scale = 0.4 + beaconPulse * 1.2;
        } else if (lightSpec.type === 'LANDING') {
          if (flight.landingLightsOn) {
            scale = 2.2;
            tempColor.setHex(0xe0f2fe);
          } else {
            scale = 0.0; // OFF during cruise
          }
        }

        tempMat.makeTranslation(tempVec.x, tempVec.y, tempVec.z);
        tempMat.scale(new THREE.Vector3(scale, scale, scale));

        this._lightMesh.setMatrixAt(instanceIdx, tempMat);
        this._lightMesh.setColorAt(instanceIdx, tempColor);
        instanceIdx++;
      }
    }

    this._lightMesh.count = instanceIdx;
    this._lightMesh.instanceMatrix.needsUpdate = true;
    if (this._lightMesh.instanceColor) {
      this._lightMesh.instanceColor.needsUpdate = true;
    }
  }

  public dispose(): void {
    if (this._lightMesh.geometry) this._lightMesh.geometry.dispose();
    if (Array.isArray(this._lightMesh.material)) {
      this._lightMesh.material.forEach((m) => m.dispose());
    } else {
      this._lightMesh.material.dispose();
    }
    this._group.clear();
  }
}
