import * as THREE from 'three';
import gsap from 'gsap';
import { IEngineManager } from '../interfaces/IEngineManager';
import { MemoryDisposer } from '../utils/MemoryDisposer';

// Modular Airport Scene Components
import { LandscapeComponent } from '../../world/components/airport/LandscapeComponent';
import { RunwayComponent } from '../../world/components/airport/RunwayComponent';
import { TaxiwayComponent } from '../../world/components/airport/TaxiwayComponent';
import { TerminalComponent } from '../../world/components/airport/TerminalComponent';
import { JetBridgesComponent } from '../../world/components/airport/JetBridgesComponent';
import { ParkedAircraftComponent } from '../../world/components/airport/ParkedAircraftComponent';
import { GroundVehiclesComponent } from '../../world/components/airport/GroundVehiclesComponent';
import { RoadsComponent } from '../../world/components/airport/RoadsComponent';
import { MetroComponent } from '../../world/components/airport/MetroComponent';
import { ControlTowerComponent } from '../../world/components/airport/ControlTowerComponent';
import { AirportLightingComponent } from '../../world/components/airport/AirportLightingComponent';
import { IndoorNavigationComponent } from '../../world/components/airport/IndoorNavigationComponent';

export class AirportManager implements IEngineManager {
  public readonly id = 'AirportManager';

  private _airportGroup = new THREE.Group();
  private _globeBasePosition = new THREE.Vector3(-19.5, 65.1, -73.4); // JFK default 3D pos
  private _normalVector = new THREE.Vector3(-0.195, 0.651, -0.734).normalize();

  // 12 Modular Subcomponents
  public readonly landscape: LandscapeComponent;
  public readonly runway: RunwayComponent;
  public readonly taxiway: TaxiwayComponent;
  public readonly terminal: TerminalComponent;
  public readonly jetBridges: JetBridgesComponent;
  public readonly parkedAircraft: ParkedAircraftComponent;
  public readonly groundVehicles: GroundVehiclesComponent;
  public readonly roads: RoadsComponent;
  public readonly metro: MetroComponent;
  public readonly controlTower: ControlTowerComponent;
  public readonly lighting: AirportLightingComponent;
  public readonly indoorNav: IndoorNavigationComponent;

  // Elevation State ("Rise from Earth")
  private _riseProgress = 1.0;
  private _isRisen = true;
  private _riseTween: gsap.core.Tween | null = null;

  // Particle Emergence FX
  private _riseParticleGroup = new THREE.Group();
  private _riseParticlesMesh?: THREE.Points;
  private _ringMesh?: THREE.Mesh;

  constructor(sceneOrManager?: any) {
    this._airportGroup.name = 'AirportDigitalTwinRoot';

    // 1. Instantiate 12 Modular Airport Subcomponents
    this.landscape = new LandscapeComponent();
    this.runway = new RunwayComponent();
    this.taxiway = new TaxiwayComponent();
    this.terminal = new TerminalComponent();
    this.jetBridges = new JetBridgesComponent();
    this.parkedAircraft = new ParkedAircraftComponent();
    this.groundVehicles = new GroundVehiclesComponent();
    this.roads = new RoadsComponent();
    this.metro = new MetroComponent();
    this.controlTower = new ControlTowerComponent();
    this.lighting = new AirportLightingComponent();
    this.indoorNav = new IndoorNavigationComponent();

    // 2. Assemble Scene Graph Hierarchy
    this._assembleModularAirport();

    // 3. Create Ground Emergence Particle Rigs
    this._buildEmergenceParticleRigs();

    // 4. Attach to Scene Manager / Scene Group if provided
    if (sceneOrManager) {
      if (sceneOrManager.airportGroup) {
        sceneOrManager.airportGroup.add(this._airportGroup);
      } else if (sceneOrManager.add) {
        sceneOrManager.add(this._airportGroup);
      }
    }

    // 5. Position and Orient naturally on the Earth Globe (JFK default)
    this.setPositionOnGlobe(40.6413, -73.7781, 100);
  }

  public get group(): THREE.Group {
    return this._airportGroup;
  }

  public get isRisen(): boolean {
    return this._isRisen;
  }

  public get riseProgress(): number {
    return this._riseProgress;
  }

  private _assembleModularAirport(): void {
    this._airportGroup.add(this.landscape.group);
    this._airportGroup.add(this.runway.group);
    this._airportGroup.add(this.taxiway.group);
    this._airportGroup.add(this.terminal.group);
    this._airportGroup.add(this.jetBridges.group);
    this._airportGroup.add(this.parkedAircraft.group);
    this._airportGroup.add(this.groundVehicles.group);
    this._airportGroup.add(this.roads.group);
    this._airportGroup.add(this.metro.group);
    this._airportGroup.add(this.controlTower.group);
    this._airportGroup.add(this.lighting.group);
    this._airportGroup.add(this.indoorNav.group);
    this._airportGroup.add(this._riseParticleGroup);
  }

  private _buildEmergenceParticleRigs(): void {
    // 1. Expanding Ground Emergence Ring
    const ringGeo = new THREE.RingGeometry(55, 62, 48);
    ringGeo.rotateX(-Math.PI / 2);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending
    });

    this._ringMesh = new THREE.Mesh(ringGeo, ringMat);
    this._ringMesh.position.set(0, 0.1, 0);
    this._riseParticleGroup.add(this._ringMesh);

    // 2. Rising Energy Particle Swarm
    const particleCount = 200;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const radius = 10 + Math.random() * 50;
      const angle = Math.random() * Math.PI * 2;
      positions[i * 3 + 0] = Math.sin(angle) * radius;
      positions[i * 3 + 1] = Math.random() * 15;
      positions[i * 3 + 2] = Math.cos(angle) * radius;

      colors[i * 3 + 0] = 0.2;
      colors[i * 3 + 1] = 0.7;
      colors[i * 3 + 2] = 1.0;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const pMat = new THREE.PointsMaterial({
      size: 0.8,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending
    });

    this._riseParticlesMesh = new THREE.Points(pGeo, pMat);
    this._riseParticleGroup.add(this._riseParticlesMesh);
  }

  /**
   * Positions and aligns the airport group on the surface of the Earth globe
   */
  public setPositionOnGlobe(lat: number, long: number, radius = 100): void {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (long + 180) * (Math.PI / 180);

    const targetPos = new THREE.Vector3(
      -(radius * Math.sin(phi) * Math.cos(theta)),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );

    this._globeBasePosition.copy(targetPos);
    this._normalVector.copy(targetPos).normalize();

    // 1. Orient local Y-axis (up) to point along Earth surface normal
    const localUp = new THREE.Vector3(0, 1, 0);
    const alignQuat = new THREE.Quaternion().setFromUnitVectors(localUp, this._normalVector);
    this._airportGroup.quaternion.copy(alignQuat);

    // 2. Rotate around normal for natural runway heading alignment
    const headingQuat = new THREE.Quaternion().setFromAxisAngle(this._normalVector, THREE.MathUtils.degToRad(-25));
    this._airportGroup.quaternion.multiplyQuaternions(headingQuat, this._airportGroup.quaternion);

    // Apply current rise height transform
    this.setRiseProgress(this._riseProgress);
  }

  /**
   * Updates height elevation & staggered vertical emergence of all modular structures
   */
  public setRiseProgress(progress: number): void {
    this._riseProgress = THREE.MathUtils.clamp(progress, 0.0, 1.0);

    // Elevation offset along Earth surface normal (at 0 progress, submerged -12 units into Earth)
    const elevOffset = (this._riseProgress - 1.0) * 12.0;
    this._airportGroup.position.copy(this._globeBasePosition).add(this._normalVector.clone().multiplyScalar(elevOffset));

    // Staggered vertical scale morphing of modular components
    const p = this._riseProgress;

    // 1. Landscape & Turf emerges first
    const landscapeScale = THREE.MathUtils.clamp((p - 0.0) / 0.35, 0.01, 1.0);
    this.landscape.group.scale.set(1, landscapeScale, 1);

    // 2. Runways, Taxiways & Roads
    const pavementScale = THREE.MathUtils.clamp((p - 0.1) / 0.4, 0.01, 1.0);
    this.runway.group.scale.set(1, pavementScale, 1);
    this.taxiway.group.scale.set(1, pavementScale, 1);
    this.roads.group.scale.set(1, pavementScale, 1);

    // 3. Main Terminal Building
    const terminalScale = THREE.MathUtils.clamp((p - 0.25) / 0.5, 0.01, 1.0);
    this.terminal.group.scale.set(1, terminalScale, 1);

    // 4. Control Tower & Jet Bridges
    const towerScale = THREE.MathUtils.clamp((p - 0.4) / 0.5, 0.01, 1.0);
    this.controlTower.group.scale.set(1, towerScale, 1);
    this.jetBridges.group.scale.set(1, towerScale, 1);

    // 5. Lighting, Metro, Aircraft & Vehicles
    const detailScale = THREE.MathUtils.clamp((p - 0.55) / 0.45, 0.01, 1.0);
    this.lighting.group.scale.set(1, detailScale, 1);
    this.metro.group.scale.set(1, detailScale, 1);
    this.parkedAircraft.group.scale.set(1, detailScale, 1);
    this.groundVehicles.group.scale.set(1, detailScale, 1);
    this.indoorNav.group.scale.set(1, detailScale, 1);

    // Emergence Particle Effects
    if (this._ringMesh) {
      const ringMat = this._ringMesh.material as THREE.MeshBasicMaterial;
      ringMat.opacity = Math.sin(p * Math.PI) * 0.8;
      const ringS = 0.5 + p * 0.5;
      this._ringMesh.scale.set(ringS, ringS, ringS);
    }

    if (this._riseParticlesMesh) {
      const pMat = this._riseParticlesMesh.material as THREE.PointsMaterial;
      pMat.opacity = Math.sin(p * Math.PI) * 0.9;
    }
  }

  /**
   * Executes the "Rise naturally from the Earth" animation
   */
  public riseFromEarth(duration = 2.4): Promise<void> {
    return new Promise((resolve) => {
      if (this._riseTween) this._riseTween.kill();

      this._isRisen = true;
      const progressObj = { progress: this._riseProgress };

      this._riseTween = gsap.to(progressObj, {
        progress: 1.0,
        duration,
        ease: 'power3.out',
        onUpdate: () => {
          this.setRiseProgress(progressObj.progress);
        },
        onComplete: () => {
          this.setRiseProgress(1.0);
          resolve();
        }
      });
    });
  }

  /**
   * Retracts the airport seamlessly back into the Earth terrain
   */
  public retractToEarth(duration = 2.0): Promise<void> {
    return new Promise((resolve) => {
      if (this._riseTween) this._riseTween.kill();

      const progressObj = { progress: this._riseProgress };

      this._riseTween = gsap.to(progressObj, {
        progress: 0.0,
        duration,
        ease: 'power3.in',
        onUpdate: () => {
          this.setRiseProgress(progressObj.progress);
        },
        onComplete: () => {
          this.setRiseProgress(0.0);
          this._isRisen = false;
          resolve();
        }
      });
    });
  }

  /**
   * Per-frame animation tick updating all animated modular components
   */
  public update(delta: number, time: number): void {
    this.runway.update(delta);
    this.parkedAircraft.update(delta);
    this.groundVehicles.update(delta);
    this.metro.update(delta);
    this.controlTower.update(delta, time);
    this.lighting.update(delta, time);
    this.indoorNav.update(delta, time);

    // Animate emergence particles when rising
    if (this._riseParticlesMesh && this._riseProgress > 0 && this._riseProgress < 1) {
      const positions = this._riseParticlesMesh.geometry.attributes.position.array as Float32Array;
      for (let i = 1; i < positions.length; i += 3) {
        positions[i] += delta * 8.0;
        if (positions[i] > 18.0) positions[i] = 0.0;
      }
      this._riseParticlesMesh.geometry.attributes.position.needsUpdate = true;
    }
  }

  public dispose(): void {
    if (this._riseTween) this._riseTween.kill();

    this.indoorNav.dispose();
    this.lighting.dispose();
    this.controlTower.dispose();
    this.metro.dispose();
    this.roads.dispose();
    this.groundVehicles.dispose();
    this.parkedAircraft.dispose();
    this.jetBridges.dispose();
    this.terminal.dispose();
    this.taxiway.dispose();
    this.runway.dispose();
    this.landscape.dispose();

    MemoryDisposer.disposeObject(this._riseParticleGroup);
    MemoryDisposer.disposeObject(this._airportGroup);
  }
}
