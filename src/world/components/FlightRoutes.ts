import * as THREE from 'three';
import { MemoryDisposer } from '../../engine/utils/MemoryDisposer';
import { GLOBAL_AIRPORT_HUBS, SplinePathGenerator } from '../../engine/domain/flight/SplinePathGenerator';
import { FlightManager } from '../../engine/domain/FlightManager';

export class FlightRoutes {
  private _group = new THREE.Group();
  private _flightManager: FlightManager;
  private _pulses: { mesh: THREE.Mesh; curve: THREE.CubicBezierCurve3; speed: number; progress: number }[] = [];
  private _hubMarkersGroup = new THREE.Group();

  constructor(earthRadius = 100) {
    this._group.name = 'FlightRoutesGroup';

    // 1. Instantiate Flight Manager orchestrator
    this._flightManager = new FlightManager(this._group, earthRadius, 1000);

    // 2. Build 3D Great Circle Arcs & Hub Pins
    this._buildRoutesAndHubs(earthRadius);
  }

  public get group(): THREE.Group {
    return this._group;
  }

  public get flightManager(): FlightManager {
    return this._flightManager;
  }

  private _buildRoutesAndHubs(radius: number): void {
    const hubs = GLOBAL_AIRPORT_HUBS;

    // Glowing Arc Material
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.35
    });

    const pulseGeo = new THREE.SphereGeometry(0.8, 12, 12);
    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.8
    });

    // Create routes between prominent hub pairs
    for (let i = 0; i < hubs.length; i++) {
      for (let j = i + 1; j < hubs.length; j++) {
        // Build 1 in 3 routes for clean aesthetic density
        if ((i + j) % 3 !== 0) continue;

        const start = SplinePathGenerator.latLongToVector3(hubs[i].lat, hubs[i].long, radius);
        const end = SplinePathGenerator.latLongToVector3(hubs[j].lat, hubs[j].long, radius);

        const distance = start.distanceTo(end);
        const mid = start.clone().add(end).multiplyScalar(0.5);
        const midLength = mid.length();
        mid.normalize().multiplyScalar(midLength + distance * 0.22);

        const control1 = start.clone().lerp(mid, 0.5);
        const control2 = end.clone().lerp(mid, 0.5);

        const curve = new THREE.CubicBezierCurve3(start, control1, control2, end);
        const points = curve.getPoints(40);
        const geometry = new THREE.BufferGeometry().setFromPoints(points);

        const line = new THREE.Line(geometry, lineMaterial);
        this._group.add(line);

        // Animated photon pulse along route
        const pulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
        this._group.add(pulseMesh);
        this._pulses.push({
          mesh: pulseMesh,
          curve,
          speed: 0.12 + Math.random() * 0.08,
          progress: Math.random()
        });
      }
    }

    // Create Airport Hub 3D Markers & Pulse Rings
    const hubRingGeo = new THREE.RingGeometry(0.6, 0.9, 24);
    const hubRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8
    });

    const hubCenterGeo = new THREE.SphereGeometry(0.5, 12, 12);
    const hubCenterMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa });

    this._hubMarkersGroup.name = 'AirportHubMarkers';

    for (const hub of hubs) {
      const pos = SplinePathGenerator.latLongToVector3(hub.lat, hub.long, radius + 0.2);

      const hubMesh = new THREE.Mesh(hubCenterGeo, hubCenterMat);
      hubMesh.position.copy(pos);
      this._hubMarkersGroup.add(hubMesh);

      const ringMesh = new THREE.Mesh(hubRingGeo, hubRingMat);
      ringMesh.position.copy(pos.clone().multiplyScalar(1.002));
      ringMesh.lookAt(pos.clone().multiplyScalar(2));
      this._hubMarkersGroup.add(ringMesh);
    }

    this._group.add(this._hubMarkersGroup);
  }

  public update(delta: number, time: number): void {
    // 1. Update Photon Pulses
    for (const pulse of this._pulses) {
      pulse.progress = (pulse.progress + pulse.speed * delta) % 1.0;
      const pos = pulse.curve.getPoint(pulse.progress);
      pulse.mesh.position.copy(pos);
    }

    // 2. Pulse Hub Ring Markers
    const pulseScale = 1.0 + Math.sin(time * 4.0) * 0.3;
    this._hubMarkersGroup.children.forEach((child) => {
      if (child instanceof THREE.Mesh && child.geometry instanceof THREE.RingGeometry) {
        child.scale.set(pulseScale, pulseScale, pulseScale);
      }
    });

    // 3. Update Master Flight Manager
    this._flightManager.update(delta, time);
  }

  public dispose(): void {
    this._flightManager.dispose();
    MemoryDisposer.disposeObject(this._group);
  }
}
