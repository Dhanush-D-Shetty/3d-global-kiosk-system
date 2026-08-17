import * as THREE from 'three';
import gsap from 'gsap';
import { CameraEngine } from '../camera/CameraEngine';
import { AirportManager } from './AirportManager';
import { WarpStreamSystem } from './flight/WarpStreamSystem';

export enum SpatialLevel {
  WORLD = 'WORLD',
  COUNTRY = 'COUNTRY',
  AIRPORT = 'AIRPORT',
  TERMINAL = 'TERMINAL',
  INDOOR_NAVIGATION = 'INDOOR_NAVIGATION'
}

export interface LevelPreset {
  level: SpatialLevel;
  label: string;
  code: string;
  flag: string;
  camPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  fov: number;
  roofDissolve: number;
}

export class SpatialTransitionManager {
  private _cameraEngine: CameraEngine;
  private _airportManager: AirportManager;
  private _warpSystem?: WarpStreamSystem;

  private _currentLevel: SpatialLevel = SpatialLevel.WORLD;
  private _isTransitioning = false;
  private _masterTimeline: gsap.core.Timeline | null = null;
  private _onLevelChangeCbs: ((level: SpatialLevel, preset: LevelPreset) => void)[] = [];

  // JFK Airport 3D World Coordinates on sphere R=100
  private static JFK_WORLD_POS = new THREE.Vector3(-19.5, 65.1, -73.4);

  private _presets: Record<SpatialLevel, LevelPreset> = {
    [SpatialLevel.WORLD]: {
      level: SpatialLevel.WORLD,
      label: 'Space Earth Orbit',
      code: 'WORLD',
      flag: '🌍',
      camPos: new THREE.Vector3(0, 50, 260),
      targetPos: new THREE.Vector3(0, 0, 0),
      fov: 45,
      roofDissolve: 0.0
    },
    [SpatialLevel.COUNTRY]: {
      level: SpatialLevel.COUNTRY,
      label: 'United States',
      code: 'USA',
      flag: '🇺🇸',
      camPos: new THREE.Vector3(-35, 110, -125),
      targetPos: SpatialTransitionManager.JFK_WORLD_POS.clone().multiplyScalar(0.7),
      fov: 48,
      roofDissolve: 0.0
    },
    [SpatialLevel.AIRPORT]: {
      level: SpatialLevel.AIRPORT,
      label: 'JFK Intl Airport',
      code: 'JFK',
      flag: '🛫',
      camPos: SpatialTransitionManager.JFK_WORLD_POS.clone().add(SpatialTransitionManager.JFK_WORLD_POS.clone().normalize().multiplyScalar(65)).add(new THREE.Vector3(0, 15, 0)),
      targetPos: SpatialTransitionManager.JFK_WORLD_POS.clone(),
      fov: 42,
      roofDissolve: 0.0
    },
    [SpatialLevel.TERMINAL]: {
      level: SpatialLevel.TERMINAL,
      label: 'Terminal 1 Concourse',
      code: 'T1',
      flag: '🏢',
      camPos: SpatialTransitionManager.JFK_WORLD_POS.clone().add(SpatialTransitionManager.JFK_WORLD_POS.clone().normalize().multiplyScalar(22)).add(new THREE.Vector3(5, 8, 5)),
      targetPos: SpatialTransitionManager.JFK_WORLD_POS.clone().add(new THREE.Vector3(5, 2, 0)),
      fov: 36,
      roofDissolve: 0.8
    },
    [SpatialLevel.INDOOR_NAVIGATION]: {
      level: SpatialLevel.INDOOR_NAVIGATION,
      label: 'Gate B14 Wayfinding',
      code: 'GATE_B14',
      flag: '🧭',
      camPos: SpatialTransitionManager.JFK_WORLD_POS.clone().add(SpatialTransitionManager.JFK_WORLD_POS.clone().normalize().multiplyScalar(8)).add(new THREE.Vector3(2, 3, 2)),
      targetPos: SpatialTransitionManager.JFK_WORLD_POS.clone().add(new THREE.Vector3(1, 1, -2)),
      fov: 30,
      roofDissolve: 0.95
    }
  };

  constructor(cameraEngine: CameraEngine, airportManager: AirportManager, warpSystem?: WarpStreamSystem) {
    this._cameraEngine = cameraEngine;
    this._airportManager = airportManager;
    this._warpSystem = warpSystem;
  }

  public get currentLevel(): SpatialLevel {
    return this._currentLevel;
  }

  public get isTransitioning(): boolean {
    return this._isTransitioning;
  }

  public get currentPreset(): LevelPreset {
    return this.getPreset(this._currentLevel);
  }

  public getPreset(level: SpatialLevel): LevelPreset {
    const base = this._presets[level];

    if (level === SpatialLevel.TERMINAL) {
      const terminalLocalPos = new THREE.Vector3(22, 6, 0);
      const terminalWorldPos = this._airportManager.group.localToWorld(terminalLocalPos.clone());
      const airportNormal = terminalWorldPos.clone().normalize();

      const camPos = terminalWorldPos.clone().add(airportNormal.multiplyScalar(22)).add(new THREE.Vector3(0, 4, 0));

      return {
        ...base,
        camPos,
        targetPos: terminalWorldPos
      };
    }

    if (level === SpatialLevel.INDOOR_NAVIGATION) {
      const indoorLocalTarget = new THREE.Vector3(11, 3, -14); // Gate B14 / Concourse hall
      const indoorWorldTarget = this._airportManager.group.localToWorld(indoorLocalTarget.clone());
      const airportNormal = indoorWorldTarget.clone().normalize();

      const camPos = indoorWorldTarget.clone().add(airportNormal.multiplyScalar(10)).add(new THREE.Vector3(0, 2, 0));

      return {
        ...base,
        camPos,
        targetPos: indoorWorldTarget
      };
    }

    return base;
  }

  public onLevelChange(cb: (level: SpatialLevel, preset: LevelPreset) => void): void {
    this._onLevelChangeCbs.push(cb);
  }

  /**
   * Morph across Spatial Levels: World -> Country -> Airport -> Terminal -> Indoor Nav
   * No loading screens. Uses Bezier camera arc, warp particles, shader dissolve, and rise animation.
   */
  public transitionToLevel(targetLevel: SpatialLevel, duration = 2.2): Promise<void> {
    return new Promise((resolve) => {
      if (this._currentLevel === targetLevel && !this._isTransitioning) {
        resolve();
        return;
      }

      this._isTransitioning = true;
      const targetPreset = this.getPreset(targetLevel);
      const startPreset = this.getPreset(this._currentLevel);

      // 1. Trigger Particle Speed Line Warp System
      if (this._warpSystem) {
        this._warpSystem.triggerWarp(duration);
      }

      // 2. Trigger Airport "Rise from Earth" elevation emergence or retraction
      if (targetLevel === SpatialLevel.WORLD || targetLevel === SpatialLevel.COUNTRY) {
        this._airportManager.retractToEarth(duration * 0.8);
      } else {
        this._airportManager.riseFromEarth(duration * 0.8);
      }

      // 3. Kill active GSAP timelines
      if (this._masterTimeline) this._masterTimeline.kill();

      this._masterTimeline = gsap.timeline({
        onComplete: () => {
          this._currentLevel = targetLevel;
          this._isTransitioning = false;
          this._notifyListeners(targetLevel, targetPreset);
          resolve();
        }
      });

      // Camera Bezier Arc Path Interpolation
      const camStart = this._cameraEngine.camera.position.clone();
      const targetStart = this._cameraEngine.target.clone();

      const progressObj = { t: 0 };
      const startFov = this._cameraEngine.camera.fov;
      const startRoofDissolve = startPreset.roofDissolve;

      this._masterTimeline.to(progressObj, {
        t: 1.0,
        duration,
        ease: 'power3.inOut',
        onUpdate: () => {
          const t = progressObj.t;

          // 3D Quadratic Bezier Arc Interpolation
          const p0 = camStart;
          const p2 = targetPreset.camPos;
          const midPoint = p0.clone().add(p2).multiplyScalar(0.5);
          const arcHeight = Math.max(p0.length(), p2.length()) + 20;
          midPoint.normalize().multiplyScalar(arcHeight);

          const currentCamPos = new THREE.Vector3(
            (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * midPoint.x + t * t * p2.x,
            (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * midPoint.y + t * t * p2.y,
            (1 - t) * (1 - t) * p0.z + 2 * (1 - t) * t * midPoint.z + t * t * p2.z
          );

          this._cameraEngine.camera.position.copy(currentCamPos);

          // Interpolate LookAt Target
          this._cameraEngine.target.lerpVectors(targetStart, targetPreset.targetPos, t);
          this._cameraEngine.camera.lookAt(this._cameraEngine.target);

          if (this._cameraEngine.controls) {
            this._cameraEngine.controls.target.copy(this._cameraEngine.target);
          }

          // FOV Breathing Animation
          const fovPeak = Math.min(68, Math.max(startFov, targetPreset.fov) + 10);
          const fovProgress = Math.sin(t * Math.PI);
          this._cameraEngine.camera.fov = THREE.MathUtils.lerp(
            THREE.MathUtils.lerp(startFov, targetPreset.fov, t),
            fovPeak,
            fovProgress * 0.35
          );
          this._cameraEngine.camera.updateProjectionMatrix();

          // Terminal Roof Dissolve Shader Progress
          const currentDissolve = THREE.MathUtils.lerp(startRoofDissolve, targetPreset.roofDissolve, t);
          this._airportManager.terminal.setDissolveProgress(currentDissolve);
        }
      });
    });
  }

  /**
   * Executes continuous automated 5-stage morphing sequence across all spatial levels
   */
  public async autoSequenceTour(stepDuration = 2.4): Promise<void> {
    const levels = [
      SpatialLevel.WORLD,
      SpatialLevel.COUNTRY,
      SpatialLevel.AIRPORT,
      SpatialLevel.TERMINAL,
      SpatialLevel.INDOOR_NAVIGATION
    ];

    for (const lvl of levels) {
      await this.transitionToLevel(lvl, stepDuration);
      await new Promise((r) => setTimeout(r, 1200));
    }
  }

  public stepZoomIn(): Promise<void> {
    const levels = Object.values(SpatialLevel);
    const currIdx = levels.indexOf(this._currentLevel);
    if (currIdx < levels.length - 1) {
      return this.transitionToLevel(levels[currIdx + 1]);
    }
    return Promise.resolve();
  }

  public stepZoomOut(): Promise<void> {
    const levels = Object.values(SpatialLevel);
    const currIdx = levels.indexOf(this._currentLevel);
    if (currIdx > 0) {
      return this.transitionToLevel(levels[currIdx - 1]);
    }
    return Promise.resolve();
  }

  private _notifyListeners(level: SpatialLevel, preset: LevelPreset): void {
    this._onLevelChangeCbs.forEach((cb) => cb(level, preset));
  }

  public dispose(): void {
    if (this._masterTimeline) this._masterTimeline.kill();
    this._onLevelChangeCbs = [];
  }
}
