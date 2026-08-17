import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AircraftFlight } from './AircraftFlight';

export class AircraftInstancedMesh {
  private _instancedMesh: THREE.InstancedMesh;
  private _maxCount: number;
  private _group = new THREE.Group();

  constructor(maxCount = 1000) {
    this._maxCount = maxCount;
    this._group.name = 'AircraftInstancedGroup';

    // 1. Build Procedural Jetliner Geometry
    const jetGeometry = this._createJetGeometry();

    // 2. Create Metallic Jet Material with smooth shading & bloom sensitivity
    const jetMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.75,
      flatShading: false
    });

    // 3. Instantiate InstancedMesh
    this._instancedMesh = new THREE.InstancedMesh(jetGeometry, jetMaterial, this._maxCount);
    this._instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (this._instancedMesh.instanceColor) {
      this._instancedMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    }
    this._instancedMesh.frustumCulled = false;
    this._group.add(this._instancedMesh);
  }

  private _createJetGeometry(): THREE.BufferGeometry {
    const geometries: THREE.BufferGeometry[] = [];

    // --- 1. Fuselage (Main Body) ---
    // Smooth aerodynamic cylinder tapering to nose cone
    const fuselageGeo = new THREE.CylinderGeometry(0.35, 0.45, 3.2, 12);
    fuselageGeo.rotateX(Math.PI / 2); // Align Z forward
    geometries.push(fuselageGeo);

    // Nose Cone
    const noseGeo = new THREE.ConeGeometry(0.35, 0.9, 12);
    noseGeo.rotateX(Math.PI / 2);
    noseGeo.translate(0, 0, 1.6 + 0.45);
    geometries.push(noseGeo);

    // Tail Cone
    const tailConeGeo = new THREE.ConeGeometry(0.35, 0.8, 10);
    tailConeGeo.rotateX(-Math.PI / 2);
    tailConeGeo.translate(0, 0.1, -1.6 - 0.4);
    geometries.push(tailConeGeo);

    // --- 2. Swept Main Wings ---
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.6);        // Root leading edge
    wingShape.lineTo(2.4, -0.4);     // Wingtip leading edge
    wingShape.lineTo(2.35, -0.75);   // Wingtip trailing edge
    wingShape.lineTo(0, -0.6);       // Root trailing edge
    wingShape.closePath();

    const extrudeSettings = { depth: 0.06, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.02, bevelThickness: 0.02 };
    const leftWingGeo = new THREE.ExtrudeGeometry(wingShape, extrudeSettings);
    leftWingGeo.rotateX(Math.PI / 2); // Lie flat X-Z plane
    leftWingGeo.translate(0, 0, 0);
    geometries.push(leftWingGeo);

    // Right Wing (Mirrored)
    const rightWingGeo = leftWingGeo.clone();
    rightWingGeo.scale(-1, 1, 1);
    geometries.push(rightWingGeo);

    // Winglet tips (Left & Right)
    const wingletGeo = new THREE.BoxGeometry(0.04, 0.35, 0.3);
    wingletGeo.translate(2.4, 0.18, -0.55);
    geometries.push(wingletGeo);

    const rightWingletGeo = wingletGeo.clone();
    rightWingletGeo.scale(-1, 1, 1);
    geometries.push(rightWingletGeo);

    // --- 3. Twin Jet Engine Nacelles ---
    const engineGeo = new THREE.CylinderGeometry(0.22, 0.2, 0.9, 10);
    engineGeo.rotateX(Math.PI / 2);
    engineGeo.translate(0.9, -0.28, 0.2); // Left engine under wing
    geometries.push(engineGeo);

    const rightEngineGeo = engineGeo.clone();
    rightEngineGeo.scale(-1, 1, 1);
    geometries.push(rightEngineGeo);

    // --- 4. Tail Assembly ---
    // Vertical Fin & Rudder
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(0, 1.1);
    finShape.lineTo(-0.5, 0.9);
    finShape.lineTo(-0.9, 0);
    finShape.closePath();

    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.05, bevelEnabled: false });
    finGeo.translate(0, 0.35, -1.3);
    geometries.push(finGeo);

    // Horizontal Tail Stabilizers
    const tailStabGeo = new THREE.BoxGeometry(1.6, 0.04, 0.5);
    tailStabGeo.translate(0, 0.25, -1.8);
    geometries.push(tailStabGeo);

    // Unify subgeometries to non-indexed with consistent attributes (position, normal, uv)
    const normalizedGeos = geometries.map((geo) => {
      const nonIndexed = geo.index ? geo.toNonIndexed() : geo.clone();
      if (!nonIndexed.attributes.uv) {
        const count = nonIndexed.attributes.position.count;
        nonIndexed.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      if (!nonIndexed.attributes.normal) {
        nonIndexed.computeVertexNormals();
      }
      return nonIndexed;
    });

    // Merge all parts into single unified BufferGeometry
    const merged = BufferGeometryUtils.mergeGeometries(normalizedGeos, false);
    if (merged) {
      merged.computeVertexNormals();
      return merged;
    }
    return new THREE.BoxGeometry(1, 0.3, 2);
  }

  public get group(): THREE.Group {
    return this._group;
  }

  public get instancedMesh(): THREE.InstancedMesh {
    return this._instancedMesh;
  }

  public updateInstances(flights: AircraftFlight[], activeCount: number): void {
    const count = Math.min(activeCount, this._maxCount);
    this._instancedMesh.count = count;

    for (let i = 0; i < count; i++) {
      const flight = flights[i];
      if (!flight) continue;

      if (flight.lodLevel === 2) {
        // Far LOD: render reduced scale matrix
        const dummyMat = flight.transformMatrix.clone().scale(new THREE.Vector3(0.5, 0.5, 0.5));
        this._instancedMesh.setMatrixAt(i, dummyMat);
      } else {
        // LOD 0 or 1: Full scale matrix
        this._instancedMesh.setMatrixAt(i, flight.transformMatrix);
      }

      this._instancedMesh.setColorAt(i, flight.color);
    }

    this._instancedMesh.instanceMatrix.needsUpdate = true;
    if (this._instancedMesh.instanceColor) {
      this._instancedMesh.instanceColor.needsUpdate = true;
    }
  }

  public dispose(): void {
    if (this._instancedMesh.geometry) this._instancedMesh.geometry.dispose();
    if (Array.isArray(this._instancedMesh.material)) {
      this._instancedMesh.material.forEach((m) => m.dispose());
    } else {
      this._instancedMesh.material.dispose();
    }
    this._group.clear();
  }
}
