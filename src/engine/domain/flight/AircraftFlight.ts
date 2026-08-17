import * as THREE from 'three';
import { AirportHub, FlightPathData, GLOBAL_AIRPORT_HUBS, SplinePathGenerator } from './SplinePathGenerator';

export enum FlightPhase {
  TAXI_TAKEOFF = 'TAXI_TAKEOFF',
  CLIMB = 'CLIMB',
  CRUISE = 'CRUISE',
  DESCENT = 'DESCENT',
  APPROACH_LANDING = 'APPROACH_LANDING',
  GATE_HOLD = 'GATE_HOLD'
}

export interface AircraftType {
  modelName: string;
  wingspan: number;
  length: number;
  cruiseSpeed: number;
  maxBankingAngle: number;
  color: THREE.Color;
  airline: string;
}

export const AIRLINE_PRESETS: { airline: string; color: number; code: string }[] = [
  { airline: 'British Airways', color: 0x2563eb, code: 'BA' },
  { airline: 'Singapore Airlines', color: 0xeab308, code: 'SQ' },
  { airline: 'Emirates', color: 0xd97706, code: 'EK' },
  { airline: 'Japan Airlines', color: 0xdc2626, code: 'JL' },
  { airline: 'Delta Air Lines', color: 0x0284c7, code: 'DL' },
  { airline: 'Lufthansa', color: 0xf59e0b, code: 'LH' },
  { airline: 'Air France', color: 0x3b82f6, code: 'AF' },
  { airline: 'Qantas', color: 0xef4444, code: 'QF' },
  { airline: 'Cathay Pacific', color: 0x10b981, code: 'CX' },
  { airline: 'United Airlines', color: 0x06b6d4, code: 'UA' }
];

export class AircraftFlight {
  public id: string;
  public flightNumber: string;
  public airline: string;
  public color: THREE.Color;

  public origin!: AirportHub;
  public destination!: AirportHub;
  public pathData!: FlightPathData;

  public progress = 0; // 0.0 to 1.0 along spline
  public baseSpeed = 0.04; // Path traversal speed per second
  public currentSpeed = 0.04;
  public phase: FlightPhase = FlightPhase.TAXI_TAKEOFF;

  // Spatial & Kinematics state
  public position = new THREE.Vector3();
  public forward = new THREE.Vector3(0, 0, 1);
  public up = new THREE.Vector3(0, 1, 0);
  public right = new THREE.Vector3(1, 0, 0);
  public transformMatrix = new THREE.Matrix4();

  // Rotations
  public pitch = 0;
  public yaw = 0;
  public roll = 0; // Banking angle in radians
  public currentRoll = 0;

  // Altitude & LOD
  public currentAltitude = 0; // Relative above ground
  public earthRadius = 100;
  public lodLevel = 0; // 0: Detailed, 1: Medium Instanced, 2: Far Imposter

  // Lighting & VFX flags
  public landingLightsOn = false;
  public isEmittingContrails = false;
  public holdTimer = 0;

  private static _instanceCounter = 100;

  constructor() {
    this.id = `FLIGHT_${AircraftFlight._instanceCounter++}`;
    const preset = AIRLINE_PRESETS[Math.floor(Math.random() * AIRLINE_PRESETS.length)];
    this.airline = preset.airline;
    this.flightNumber = `${preset.code}-${100 + Math.floor(Math.random() * 899)}`;
    this.color = new THREE.Color(preset.color);
    this.baseSpeed = 0.03 + Math.random() * 0.02;
  }

  public initRoute(origin: AirportHub, destination: AirportHub, earthRadius = 100): void {
    this.origin = origin;
    this.destination = destination;
    this.earthRadius = earthRadius;
    const cruiseAlt = 4.5 + Math.random() * 4.0;
    this.pathData = SplinePathGenerator.createFlightPath(origin, destination, earthRadius, cruiseAlt);
    this.progress = 0;
    this.phase = FlightPhase.TAXI_TAKEOFF;
    this.holdTimer = 0;
    this.currentRoll = 0;
    this.updateKinematics(0, 0);
  }

  public update(delta: number, _time: number, speedMultiplier = 1.0): void {
    if (this.phase === FlightPhase.GATE_HOLD) {
      this.holdTimer -= delta * speedMultiplier;
      if (this.holdTimer <= 0) {
        // Trigger turnaround takeoff on new route
        const hubs = GLOBAL_AIRPORT_HUBS;
        const nextDest = hubs[Math.floor(Math.random() * hubs.length)];
        const newOrigin = this.destination;
        const validDest = nextDest.code === newOrigin.code ? hubs[(hubs.indexOf(nextDest) + 1) % hubs.length] : nextDest;
        this.initRoute(newOrigin, validDest, this.earthRadius);
      }
      return;
    }

    // Determine current phase & speed modulation
    if (this.progress < 0.12) {
      this.phase = FlightPhase.TAXI_TAKEOFF;
      const takeoffFactor = Math.min(1.0, this.progress / 0.12);
      this.currentSpeed = this.baseSpeed * (0.3 + 0.7 * takeoffFactor);
      this.landingLightsOn = true;
    } else if (this.progress < 0.25) {
      this.phase = FlightPhase.CLIMB;
      this.currentSpeed = this.baseSpeed;
      this.landingLightsOn = false;
    } else if (this.progress < 0.80) {
      this.phase = FlightPhase.CRUISE;
      this.currentSpeed = this.baseSpeed * 1.1; // Cruising cruise boost
      this.landingLightsOn = false;
    } else if (this.progress < 0.92) {
      this.phase = FlightPhase.DESCENT;
      this.currentSpeed = this.baseSpeed * 0.85;
      this.landingLightsOn = true;
    } else if (this.progress < 1.0) {
      this.phase = FlightPhase.APPROACH_LANDING;
      const landingFactor = (1.0 - this.progress) / 0.08;
      this.currentSpeed = this.baseSpeed * (0.2 + 0.65 * landingFactor);
      this.landingLightsOn = true;
    }

    // Advance flight progress along spline
    const effectiveSpeed = this.currentSpeed * speedMultiplier;
    this.progress += (effectiveSpeed * delta) / (this.pathData.totalDistance * 0.01 + 1.0);

    if (this.progress >= 1.0) {
      this.progress = 1.0;
      this.phase = FlightPhase.GATE_HOLD;
      this.holdTimer = 2.0 + Math.random() * 3.0; // Ground gate pause
      return;
    }

    this.updateKinematics(delta, effectiveSpeed);
  }

  public updateKinematics(delta: number, effectiveSpeed: number): void {
    if (!this.pathData || !this.pathData.curve) return;

    const t = THREE.MathUtils.clamp(this.progress, 0, 1);
    this.position.copy(this.pathData.curve.getPointAt(t));

    // Calculate Surface altitude above Earth ground
    const currentDistFromCenter = this.position.length();
    this.currentAltitude = currentDistFromCenter - this.earthRadius;
    this.isEmittingContrails = this.currentAltitude >= 4.0;

    // Tangent (Forward Direction)
    this.forward.copy(this.pathData.curve.getTangentAt(t)).normalize();

    // Radial Up vector from sphere center to aircraft position
    const surfaceNormal = this.position.clone().normalize();

    // Path Curvature & Banking Roll calculation
    const curvature = SplinePathGenerator.calculateCurvature(this.pathData.curve, t, 0.015);
    
    // Determine turn direction using cross product of tangent & normal
    const tangentNext = this.pathData.curve.getTangentAt(Math.min(1, t + 0.015)).normalize();
    const turnCross = this.forward.clone().cross(tangentNext);
    const turnDirection = Math.sign(turnCross.dot(surfaceNormal));

    // Target Banking angle: roll into turns (max ~35 degrees = 0.6 rad)
    const targetRoll = THREE.MathUtils.clamp(
      turnDirection * curvature * effectiveSpeed * 80.0,
      -0.65,
      0.65
    );

    // Smooth lerp banking roll with spring damping
    const rollLerpFactor = Math.min(1.0, delta * 6.0);
    this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, targetRoll, rollLerpFactor);
    this.roll = this.currentRoll;

    // Pitch Angle based on vertical climb rate
    const pointAhead = this.pathData.curve.getPointAt(Math.min(1, t + 0.008));
    const verticalDelta = pointAhead.length() - currentDistFromCenter;
    this.pitch = THREE.MathUtils.clamp(verticalDelta * 2.5, -0.25, 0.35);

    // Construct local rotated basis vectors (Right, Up, Forward)
    // 1. Base Up vector = surface normal
    this.up.copy(surfaceNormal);

    // 2. Right vector = Forward x Base Up
    this.right.crossVectors(this.forward, this.up).normalize();

    // 3. Re-orthogonalize Up vector = Right x Forward
    this.up.crossVectors(this.right, this.forward).normalize();

    // 4. Apply Banking Roll tilt around Forward axis
    if (Math.abs(this.roll) > 0.001) {
      const rollMatrix = new THREE.Matrix4().makeRotationAxis(this.forward, this.roll);
      this.up.applyMatrix4(rollMatrix).normalize();
      this.right.crossVectors(this.forward, this.up).normalize();
    }

    // Build 4x4 Transformation Matrix
    // Columns: [Right, Up, Forward, Position]
    const te = this.transformMatrix.elements;
    te[0] = this.right.x;  te[4] = this.up.x;  te[8]  = this.forward.x; te[12] = this.position.x;
    te[1] = this.right.y;  te[5] = this.up.y;  te[9]  = this.forward.y; te[13] = this.position.y;
    te[2] = this.right.z;  te[6] = this.up.z;  te[10] = this.forward.z; te[14] = this.position.z;
    te[3] = 0;             te[7] = 0;         te[11] = 0;              te[15] = 1;
  }
}
