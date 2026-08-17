import * as THREE from 'three';
import { MemoryDisposer } from '../../../engine/utils/MemoryDisposer';

interface AnimatedVehicle {
  mesh: THREE.Group;
  speed: number;
  progress: number;
  pathRadius: number;
  centerZ: number;
}

export class GroundVehiclesComponent {
  private _group = new THREE.Group();
  private _vehicles: AnimatedVehicle[] = [];

  constructor() {
    this._group.name = 'AirportGroundVehiclesComponent';
    this._buildVehicles();
  }

  public get group(): THREE.Group {
    return this._group;
  }

  private _createBaggageTugMesh(color = 0xf59e0b): THREE.Group {
    const tugGroup = new THREE.Group();

    // Chassis Body
    const bodyGeo = new THREE.BoxGeometry(1.8, 0.9, 2.6);
    const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.4 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.45;
    tugGroup.add(body);

    // Driver Cab
    const cabGeo = new THREE.BoxGeometry(1.6, 0.8, 1.2);
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1 });
    const cab = new THREE.Mesh(cabGeo, glassMat);
    cab.position.set(0, 1.1, 0.4);
    tugGroup.add(cab);

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const w1 = new THREE.Mesh(wheelGeo, wheelMat); w1.position.set(-0.95, 0.35, 0.9); tugGroup.add(w1);
    const w2 = new THREE.Mesh(wheelGeo, wheelMat); w2.position.set(0.95, 0.35, 0.9); tugGroup.add(w2);
    const w3 = new THREE.Mesh(wheelGeo, wheelMat); w3.position.set(-0.95, 0.35, -0.9); tugGroup.add(w3);
    const w4 = new THREE.Mesh(wheelGeo, wheelMat); w4.position.set(0.95, 0.35, -0.9); tugGroup.add(w4);

    // Headlights & Amber Roof Beacon
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const amberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const lightGeo = new THREE.SphereGeometry(0.14, 8, 8);

    const hl1 = new THREE.Mesh(lightGeo, whiteMat); hl1.position.set(-0.6, 0.6, 1.32); tugGroup.add(hl1);
    const hl2 = new THREE.Mesh(lightGeo, whiteMat); hl2.position.set(0.6, 0.6, 1.32); tugGroup.add(hl2);

    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 8), amberMat);
    beacon.position.set(0, 1.6, 0.4);
    tugGroup.add(beacon);

    // Luggage Cart Trailers (Towed train)
    for (let c = 1; c <= 2; c++) {
      const cartGeo = new THREE.BoxGeometry(1.6, 0.7, 2.0);
      const cartMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6 });
      const cart = new THREE.Mesh(cartGeo, cartMat);
      cart.position.set(0, 0.4, -2.4 - c * 2.2);
      tugGroup.add(cart);
    }

    return tugGroup;
  }

  private _createFuelTruckMesh(): THREE.Group {
    const group = new THREE.Group();

    // Cabin
    const cabGeo = new THREE.BoxGeometry(2.0, 1.4, 1.8);
    const cabMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
    const cab = new THREE.Mesh(cabGeo, cabMat);
    cab.position.set(0, 0.7, 2.0);
    group.add(cab);

    // Fuel Tanker Body
    const tankGeo = new THREE.CylinderGeometry(1.0, 1.0, 4.0, 16);
    tankGeo.rotateX(Math.PI / 2);
    const tankMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.8, roughness: 0.2 });
    const tank = new THREE.Mesh(tankGeo, tankMat);
    tank.position.set(0, 1.2, -1.2);
    group.add(tank);

    return group;
  }

  private _buildVehicles(): void {
    // 1. Yellow Baggage Tug
    const tug1 = this._createBaggageTugMesh(0xf59e0b);
    this._group.add(tug1);
    this._vehicles.push({ mesh: tug1, speed: 0.16, progress: 0.0, pathRadius: 20, centerZ: -12 });

    // 2. Blue Apron Support Van
    const tug2 = this._createBaggageTugMesh(0x0284c7);
    this._group.add(tug2);
    this._vehicles.push({ mesh: tug2, speed: 0.12, progress: 0.45, pathRadius: 25, centerZ: 12 });

    // 3. Fuel Tanker Truck
    const fuelTruck = this._createFuelTruckMesh();
    this._group.add(fuelTruck);
    this._vehicles.push({ mesh: fuelTruck, speed: 0.08, progress: 0.75, pathRadius: 30, centerZ: 0 });
  }

  public update(delta: number): void {
    this._vehicles.forEach((v) => {
      v.progress += v.speed * delta;
      const angle = v.progress * Math.PI * 2;

      const x = Math.sin(angle) * v.pathRadius + 6;
      const z = Math.cos(angle) * (v.pathRadius * 0.7) + v.centerZ;

      v.mesh.position.set(x, 0.4, z);

      // Orient vehicle along tangent of curved path
      const tangentAngle = Math.atan2(Math.cos(angle) * v.pathRadius, -Math.sin(angle) * (v.pathRadius * 0.7));
      v.mesh.rotation.y = tangentAngle;
    });
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
