import * as THREE from 'three';
import { IEngineManager } from '../interfaces/IEngineManager';
import { SceneManager } from '../core/SceneManager';
import { FlightPool } from './flight/FlightPool';
import { AircraftInstancedMesh } from './flight/AircraftInstancedMesh';
import { NavigationLights } from './flight/NavigationLights';
import { ContrailSystem } from './flight/ContrailSystem';
import { AircraftFlight } from './flight/AircraftFlight';
import { MemoryDisposer } from '../utils/MemoryDisposer';

export class FlightManager implements IEngineManager {
  public readonly id = 'FlightManager';

  private _sceneManager?: SceneManager;
  private _flightGroup = new THREE.Group();

  // Systems
  private _flightPool: FlightPool;
  private _instancedMesh: AircraftInstancedMesh;
  private _navLights: NavigationLights;
  private _contrails: ContrailSystem;

  // Camera & Tracking state
  private _camera?: THREE.Camera;
  private _trackedFlight: AircraftFlight | null = null;
  private _simulationSpeed = 1.0;

  // Visual toggles
  public showContrails = true;
  public showNavLights = true;

  constructor(sceneManagerOrGroup?: SceneManager | THREE.Group, earthRadius = 100, maxCapacity = 1000) {
    this._flightGroup.name = 'FlightSystemRootGroup';

    this._flightPool = new FlightPool(maxCapacity, 350, earthRadius);
    this._instancedMesh = new AircraftInstancedMesh(maxCapacity);
    this._navLights = new NavigationLights(maxCapacity);
    this._contrails = new ContrailSystem(6000);

    this._flightGroup.add(this._instancedMesh.group);
    this._flightGroup.add(this._navLights.group);
    this._flightGroup.add(this._contrails.group);

    if (sceneManagerOrGroup) {
      if ('globeGroup' in sceneManagerOrGroup && sceneManagerOrGroup.globeGroup) {
        this._sceneManager = sceneManagerOrGroup;
        this._sceneManager.globeGroup.add(this._flightGroup);
      } else if (sceneManagerOrGroup instanceof THREE.Group) {
        sceneManagerOrGroup.add(this._flightGroup);
      } else if ('scene' in sceneManagerOrGroup && sceneManagerOrGroup.scene) {
        (sceneManagerOrGroup as any).scene.add(this._flightGroup);
      }
    }
  }

  public get group(): THREE.Group {
    return this._flightGroup;
  }

  public get flightPool(): FlightPool {
    return this._flightPool;
  }

  public setCamera(camera: THREE.Camera): void {
    this._camera = camera;
  }

  public setAircraftCount(count: number): void {
    this._flightPool.setActiveCount(count);
  }

  public get activeCount(): number {
    return this._flightPool.activeCount;
  }

  public set simulationSpeed(speed: number) {
    this._simulationSpeed = THREE.MathUtils.clamp(speed, 0.1, 10.0);
  }

  public get simulationSpeed(): number {
    return this._simulationSpeed;
  }

  public get trackedFlight(): AircraftFlight | null {
    return this._trackedFlight;
  }

  public trackFlight(flightOrId: AircraftFlight | string | null): void {
    if (typeof flightOrId === 'string') {
      const found = this._flightPool.flights.find(f => f.id === flightOrId || f.flightNumber === flightOrId);
      this._trackedFlight = found || null;
    } else {
      this._trackedFlight = flightOrId;
    }
  }

  public update(delta: number, time: number): void {
    const activeFlights = this._flightPool.flights;
    const activeCount = this._flightPool.activeCount;

    // 1. Update Flight Kinematics & States
    for (let i = 0; i < activeCount; i++) {
      const flight = activeFlights[i];
      flight.update(delta, time, this._simulationSpeed);

      // Evaluate Camera Distance LOD
      if (this._camera) {
        const dist = this._camera.position.distanceTo(flight.position);
        if (dist < 90) {
          flight.lodLevel = 0; // Close LOD
        } else if (dist < 280) {
          flight.lodLevel = 1; // Mid LOD
        } else {
          flight.lodLevel = 2; // Far LOD
        }
      }
    }

    // 2. Render GPU Instanced Aircraft Meshes
    this._instancedMesh.updateInstances(activeFlights, activeCount);

    // 3. Render Navigation Lights
    if (this.showNavLights) {
      this._navLights.group.visible = true;
      this._navLights.update(activeFlights, activeCount, time);
    } else {
      this._navLights.group.visible = false;
    }

    // 4. Render Contrails & Engine Exhaust Particles
    if (this.showContrails) {
      this._contrails.group.visible = true;
      this._contrails.update(activeFlights, activeCount, delta * this._simulationSpeed);
    } else {
      this._contrails.group.visible = false;
    }
  }

  public getClosestFlightToRay(ray: THREE.Ray, maxDistance = 15): AircraftFlight | null {
    const activeFlights = this._flightPool.flights;
    const activeCount = this._flightPool.activeCount;

    let closestFlight: AircraftFlight | null = null;
    let minDistance = maxDistance;

    const closestPointOnRay = new THREE.Vector3();

    for (let i = 0; i < activeCount; i++) {
      const flight = activeFlights[i];
      ray.closestPointToPoint(flight.position, closestPointOnRay);
      const dist = closestPointOnRay.distanceTo(flight.position);

      if (dist < minDistance) {
        minDistance = dist;
        closestFlight = flight;
      }
    }

    return closestFlight;
  }

  public dispose(): void {
    this._contrails.dispose();
    this._navLights.dispose();
    this._instancedMesh.dispose();
    MemoryDisposer.disposeObject(this._flightGroup);
  }
}
