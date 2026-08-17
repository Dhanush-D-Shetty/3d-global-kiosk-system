import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';

export enum CameraMode {
  IDLE = 'IDLE',
  CINEMATIC = 'CINEMATIC',
  FOLLOW = 'FOLLOW',
  TRANSITION = 'TRANSITION',
  ZOOM = 'ZOOM',
  AIRPORT = 'AIRPORT',
  TERMINAL = 'TERMINAL',
  FREE = 'FREE'
}

export interface CameraTransitionOptions {
  duration?: number;
  ease?: string;
  fov?: number;
  arcHeight?: number;
  onComplete?: () => void;
}

export interface FollowOptions {
  offset?: THREE.Vector3;
  lookAtOffset?: THREE.Vector3;
  smoothness?: number;
}

export interface AirportPreset {
  name: string;
  code: string;
  lat: number;
  long: number;
}

export class CameraEngine {
  private _camera: THREE.PerspectiveCamera;
  private _controls: OrbitControls | null = null;
  private _domElement: HTMLElement | null = null;

  // Active Mode & State
  private _mode: CameraMode = CameraMode.IDLE;
  private _previousMode: CameraMode = CameraMode.IDLE;

  // Target Vector
  private _target = new THREE.Vector3(0, 0, 0);

  // Follow Mode State
  private _followTarget: THREE.Object3D | THREE.Vector3 | null = null;
  private _followOffset = new THREE.Vector3(0, 15, 30);
  private _followLookAtOffset = new THREE.Vector3(0, 0, 0);
  private _followSmoothness = 0.08;

  // Idle Mode State
  private _idleRadius = 260;
  private _idleAngle = 0;
  private _idleSpeed = 0.08;
  private _idleInactivityTimeout = 6.0; // seconds
  private _lastInteractionTime = Date.now();
  private _autoIdleEnabled = false; // Disable auto-idle by default so camera stays locked on selected targets

  public setAutoIdleEnabled(enabled: boolean): void {
    this._autoIdleEnabled = enabled;
    if (enabled) {
      this._lastInteractionTime = Date.now();
    }
  }

  public get autoIdleEnabled(): boolean {
    return this._autoIdleEnabled;
  }

  // GSAP Timelines & Tweens Tracking
  private _activeTimeline: gsap.core.Timeline | null = null;
  private _activeTweens: gsap.core.Tween[] = [];

  // Airport Presets
  private _airports: Record<string, AirportPreset> = {
    JFK: { name: 'John F. Kennedy Intl', code: 'JFK', lat: 40.6413, long: -73.7781 },
    LHR: { name: 'London Heathrow', code: 'LHR', lat: 51.4700, long: -0.4543 },
    HND: { name: 'Tokyo Haneda', code: 'HND', lat: 35.5494, long: 139.7798 },
    DXB: { name: 'Dubai International', code: 'DXB', lat: 25.2532, long: 55.3657 },
    SIN: { name: 'Singapore Changi', code: 'SIN', lat: 1.3644, long: 103.9915 },
    LAX: { name: 'Los Angeles Intl', code: 'LAX', lat: 33.9416, long: -118.4085 },
    SYD: { name: 'Sydney Kingsford Smith', code: 'SYD', lat: -33.9399, long: 151.1753 }
  };

  constructor(domElement?: HTMLElement, width = window.innerWidth, height = window.innerHeight) {
    this._domElement = domElement || null;
    const aspect = width / height;

    this._camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 2000);
    this._camera.position.set(0, 50, 260);
    this._camera.lookAt(this._target);

    if (this._domElement) {
      this._initOrbitControls();
    }
  }

  // ---------------------------------------------------------
  // Public Properties
  // ---------------------------------------------------------
  public get camera(): THREE.PerspectiveCamera {
    return this._camera;
  }

  public get controls(): OrbitControls | null {
    return this._controls;
  }

  public get target(): THREE.Vector3 {
    return this._target;
  }

  public get mode(): CameraMode {
    return this._mode;
  }

  public get previousMode(): CameraMode {
    return this._previousMode;
  }

  // ---------------------------------------------------------
  // Controls Initialization & User Interaction Handlers
  // ---------------------------------------------------------
  private _initOrbitControls(): void {
    if (!this._domElement) return;

    this._controls = new OrbitControls(this._camera, this._domElement);
    this._controls.enableDamping = true;
    this._controls.dampingFactor = 0.05;
    this._controls.minDistance = 10;
    this._controls.maxDistance = 600;
    this._controls.target.copy(this._target);

    this._controls.addEventListener('start', () => {
      this._onUserInteractionStart();
    });

    this._controls.addEventListener('end', () => {
      this._lastInteractionTime = Date.now();
    });
  }

  private _onUserInteractionStart(): void {
    this._lastInteractionTime = Date.now();
    if (this._mode === CameraMode.IDLE || this._mode === CameraMode.CINEMATIC) {
      this._killTweens();
      this.setMode(CameraMode.FREE);
    }
  }

  public setMode(mode: CameraMode): void {
    if (this._mode === mode) return;

    this._previousMode = this._mode;
    this._mode = mode;

    if (this._controls) {
      this._controls.enabled = mode === CameraMode.FREE || mode === CameraMode.IDLE || mode === CameraMode.ZOOM;
    }
  }

  // ---------------------------------------------------------
  // 1. IDLE CAMERA MODE
  // ---------------------------------------------------------
  public startIdleMode(radius = 260, speed = 0.08): void {
    this._killTweens();
    this.setMode(CameraMode.IDLE);

    this._idleRadius = radius;
    this._idleSpeed = speed;

    const currentPos = this._camera.position.clone().sub(this._target);
    this._idleAngle = Math.atan2(currentPos.x, currentPos.z);

    if (this._controls) {
      this._controls.enabled = false;
    }
  }

  // ---------------------------------------------------------
  // 2. CINEMATIC CAMERA MODE
  // ---------------------------------------------------------
  public playCinematicSequence(waypoints?: Array<{ position: THREE.Vector3; target: THREE.Vector3; duration?: number; fov?: number }>): Promise<void> {
    return new Promise((resolve) => {
      this._killTweens();
      this.setMode(CameraMode.CINEMATIC);

      if (this._controls) this._controls.enabled = false;

      const sequence = waypoints && waypoints.length > 0 ? waypoints : [
        { position: new THREE.Vector3(0, 150, 320), target: new THREE.Vector3(0, 0, 0), duration: 3.0, fov: 50 },
        { position: new THREE.Vector3(220, 40, 140), target: new THREE.Vector3(0, 10, 0), duration: 3.5, fov: 40 },
        { position: new THREE.Vector3(-180, 80, -180), target: new THREE.Vector3(0, 0, 0), duration: 4.0, fov: 35 },
        { position: new THREE.Vector3(0, 50, 240), target: new THREE.Vector3(0, 0, 0), duration: 3.0, fov: 45 }
      ];

      this._activeTimeline = gsap.timeline({
        onComplete: () => {
          this.startIdleMode();
          resolve();
        }
      });

      sequence.forEach((wp, index) => {
        const dur = wp.duration || 3.0;

        this._activeTimeline?.to(
          this._camera.position,
          {
            x: wp.position.x,
            y: wp.position.y,
            z: wp.position.z,
            duration: dur,
            ease: index === 0 ? 'power2.inOut' : 'sine.inOut'
          },
          index === 0 ? 0 : `>-0.2`
        );

        this._activeTimeline?.to(
          this._target,
          {
            x: wp.target.x,
            y: wp.target.y,
            z: wp.target.z,
            duration: dur,
            ease: 'sine.inOut',
            onUpdate: () => {
              this._camera.lookAt(this._target);
              if (this._controls) this._controls.target.copy(this._target);
            }
          },
          `<`
        );

        if (wp.fov) {
          this._activeTimeline?.to(
            this._camera,
            {
              fov: wp.fov,
              duration: dur,
              ease: 'sine.inOut',
              onUpdate: () => this._camera.updateProjectionMatrix()
            },
            `<`
          );
        }
      });
    });
  }

  // ---------------------------------------------------------
  // 3. FOLLOW CAMERA MODE
  // ---------------------------------------------------------
  public follow(target: THREE.Object3D | THREE.Vector3, options?: FollowOptions): void {
    this._killTweens();
    this.setMode(CameraMode.FOLLOW);

    this._followTarget = target;
    if (options?.offset) this._followOffset.copy(options.offset);
    if (options?.lookAtOffset) this._followLookAtOffset.copy(options.lookAtOffset);
    if (options?.smoothness !== undefined) this._followSmoothness = options.smoothness;

    if (this._controls) this._controls.enabled = false;
  }

  // ---------------------------------------------------------
  // 4. TRANSITION CAMERA MODE (GSAP Bezier Curve Transition)
  // ---------------------------------------------------------
  public transitionTo(position: THREE.Vector3, target: THREE.Vector3, options?: CameraTransitionOptions): Promise<void> {
    return new Promise((resolve) => {
      this._killTweens();
      this.setMode(CameraMode.TRANSITION);

      if (this._controls) this._controls.enabled = false;

      const duration = options?.duration || 2.2;
      const ease = options?.ease || 'power3.inOut';
      const targetFov = options?.fov || 45;

      const startPos = this._camera.position.clone();
      const midPoint = startPos.clone().add(position).multiplyScalar(0.5);
      const startDist = startPos.length();
      const endDist = position.length();
      const maxDist = Math.max(startDist, endDist) + (options?.arcHeight || 35);
      midPoint.normalize().multiplyScalar(maxDist);

      const progressObj = { t: 0 };
      const initialFov = this._camera.fov;
      const midFov = Math.min(68, initialFov + 10);

      const tween = gsap.to(progressObj, {
        t: 1,
        duration,
        ease,
        onUpdate: () => {
          const t = progressObj.t;
          // Quadratic Bezier interpolation
          const p0 = startPos;
          const p1 = midPoint;
          const p2 = position;

          const currentX = (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x;
          const currentY = (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y;
          const currentZ = (1 - t) * (1 - t) * p0.z + 2 * (1 - t) * t * p1.z + t * t * p2.z;

          this._camera.position.set(currentX, currentY, currentZ);

          // Interpolate target lookAt smoothly
          this._target.lerpVectors(this._target, target, 0.08);
          this._camera.lookAt(this._target);

          if (this._controls) {
            this._controls.target.copy(this._target);
          }

          // FOV breathing
          const fovProgress = Math.sin(t * Math.PI);
          this._camera.fov = THREE.MathUtils.lerp(
            THREE.MathUtils.lerp(initialFov, targetFov, t),
            midFov,
            fovProgress * 0.35
          );
          this._camera.updateProjectionMatrix();
        },
        onComplete: () => {
          this._camera.fov = targetFov;
          this._camera.updateProjectionMatrix();
          this._target.copy(target);

          if (this._controls) {
            this._controls.target.copy(target);
            this._controls.enabled = true;
            this._controls.update();
          }

          this.setMode(CameraMode.FREE);
          if (options?.onComplete) options.onComplete();
          resolve();
        }
      });

      this._activeTweens.push(tween);
    });
  }

  // ---------------------------------------------------------
  // 5. ZOOM CAMERA MODE
  // ---------------------------------------------------------
  public zoomTo(targetPos: THREE.Vector3, distance = 80, duration = 1.8): Promise<void> {
    const normal = targetPos.clone().normalize();
    const camPos = targetPos.clone().add(normal.multiplyScalar(distance));
    return this.transitionTo(camPos, targetPos, { duration, ease: 'power2.out', fov: 40 });
  }

  public zoomToLatLong(lat: number, long: number, radius = 100, distance = 80, duration = 2.0): Promise<void> {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (long + 180) * (Math.PI / 180);

    const x = -(radius * Math.sin(phi) * Math.cos(theta));
    const z = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);

    const targetPos = new THREE.Vector3(x, y, z);
    return this.zoomTo(targetPos, distance, duration);
  }

  // ---------------------------------------------------------
  // 6. AIRPORT CAMERA MODE
  // ---------------------------------------------------------
  public focusAirport(codeOrLatLong: string | { lat: number; long: number }, distance = 135, duration = 2.4): Promise<void> {
    this._killTweens();
    this.setMode(CameraMode.AIRPORT);

    let lat = 0;
    let long = 0;

    if (typeof codeOrLatLong === 'string') {
      const preset = this._airports[codeOrLatLong.toUpperCase()] || this._airports['JFK'];
      lat = preset.lat;
      long = preset.long;
    } else {
      lat = codeOrLatLong.lat;
      long = codeOrLatLong.long;
    }

    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (long + 180) * (Math.PI / 180);
    const radius = 100;

    const targetPos = new THREE.Vector3(
      -(radius * Math.sin(phi) * Math.cos(theta)),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );

    const normal = targetPos.clone().normalize();
    const upVector = new THREE.Vector3(0, 1, 0);
    const sideVector = new THREE.Vector3().crossVectors(normal, upVector).normalize();
    const elevatedNormal = normal.clone().add(upVector.multiplyScalar(0.35)).add(sideVector.multiplyScalar(0.2)).normalize();

    const camPos = targetPos.clone().add(elevatedNormal.multiplyScalar(distance));

    return this.transitionTo(camPos, targetPos, {
      duration,
      ease: 'power3.inOut',
      fov: 42,
      onComplete: () => {
        this.setMode(CameraMode.AIRPORT);
      }
    });
  }

  // ---------------------------------------------------------
  // 7. TERMINAL CAMERA MODE
  // ---------------------------------------------------------
  public focusTerminal(terminalPos: THREE.Vector3, distance = 25, duration = 2.0): Promise<void> {
    this._killTweens();
    this.setMode(CameraMode.TERMINAL);

    const normal = terminalPos.clone().normalize();
    const camPos = terminalPos.clone().add(normal.multiplyScalar(distance)).add(new THREE.Vector3(0, 6, 0));

    return this.transitionTo(camPos, terminalPos, {
      duration,
      ease: 'power3.out',
      fov: 35,
      onComplete: () => {
        this.setMode(CameraMode.TERMINAL);
      }
    });
  }

  // ---------------------------------------------------------
  // Per-Frame Update Loop
  // ---------------------------------------------------------
  public update(delta = 0.016, time = performance.now() * 0.001): void {
    // 1. Auto-Idle Inactivity Check
    if (
      this._autoIdleEnabled &&
      this._mode === CameraMode.FREE &&
      Date.now() - this._lastInteractionTime > this._idleInactivityTimeout * 1000
    ) {
      this.startIdleMode();
    }

    // 2. Camera Mode Logic Updates
    switch (this._mode) {
      case CameraMode.IDLE:
        this._updateIdleMode(delta, time);
        break;

      case CameraMode.FOLLOW:
        this._updateFollowMode(delta);
        break;

      case CameraMode.AIRPORT:
      case CameraMode.TERMINAL:
        this._updateAmbientFloating(time);
        break;

      case CameraMode.FREE:
      default:
        if (this._controls && this._controls.enabled) {
          this._controls.update();
        } else {
          this._camera.lookAt(this._target);
        }
        break;
    }
  }

  private _updateIdleMode(delta: number, time: number): void {
    this._idleAngle += this._idleSpeed * delta;

    const x = Math.sin(this._idleAngle) * this._idleRadius;
    const z = Math.cos(this._idleAngle) * this._idleRadius;
    const y = Math.sin(time * 0.4) * 20.0 + 40.0;

    this._camera.position.set(
      this._target.x + x,
      this._target.y + y,
      this._target.z + z
    );

    this._camera.lookAt(this._target);
    if (this._controls) {
      this._controls.target.copy(this._target);
    }
  }

  private _updateFollowMode(delta: number): void {
    if (!this._followTarget) return;

    const targetPos = new THREE.Vector3();
    if (this._followTarget instanceof THREE.Object3D) {
      this._followTarget.getWorldPosition(targetPos);
    } else {
      targetPos.copy(this._followTarget);
    }

    // Direction vector outward from globe center to target
    const outwardDir = targetPos.clone().normalize();
    const upDir = new THREE.Vector3(0, 1, 0);
    const sideDir = new THREE.Vector3().crossVectors(outwardDir, upDir).normalize();

    // Position camera in world space relative to target
    const camOffset = outwardDir.clone().multiplyScalar(this._followOffset.z)
      .add(upDir.clone().multiplyScalar(this._followOffset.y))
      .add(sideDir.clone().multiplyScalar(this._followOffset.x));

    const desiredCamPos = targetPos.clone().add(camOffset);
    const desiredLookAt = targetPos.clone().add(this._followLookAtOffset);

    const lerpFactor = 1 - Math.exp(-this._followSmoothness * delta * 60);

    this._camera.position.lerp(desiredCamPos, lerpFactor);
    this._target.lerp(desiredLookAt, lerpFactor);

    this._camera.lookAt(this._target);
    if (this._controls) {
      this._controls.target.copy(this._target);
    }
  }

  private _updateAmbientFloating(time: number): void {
    const floatX = Math.sin(time * 0.5) * 0.6;
    const floatY = Math.cos(time * 0.7) * 0.4;

    this._camera.position.x += floatX * 0.02;
    this._camera.position.y += floatY * 0.02;
    this._camera.lookAt(this._target);

    if (this._controls && this._controls.enabled) {
      this._controls.update();
    }
  }

  // ---------------------------------------------------------
  // Utilities & Disposal
  // ---------------------------------------------------------
  public updateAspect(width: number, height: number): void {
    this._camera.aspect = width / height;
    this._camera.updateProjectionMatrix();
  }

  public flyTo(position: THREE.Vector3, target: THREE.Vector3, duration = 2.0): Promise<void> {
    return this.transitionTo(position, target, { duration });
  }

  private _killTweens(): void {
    if (this._activeTimeline) {
      this._activeTimeline.kill();
      this._activeTimeline = null;
    }
    this._activeTweens.forEach((t) => t.kill());
    this._activeTweens = [];
    gsap.killTweensOf(this._camera.position);
    gsap.killTweensOf(this._target);
    gsap.killTweensOf(this._camera);
  }

  public dispose(): void {
    this._killTweens();
    if (this._controls) {
      this._controls.dispose();
      this._controls = null;
    }
  }
}
