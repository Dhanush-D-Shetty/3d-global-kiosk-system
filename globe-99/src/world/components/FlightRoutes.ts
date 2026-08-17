import * as THREE from 'three';
import { MemoryDisposer } from '../../engine/utils/MemoryDisposer';

export interface HubLocation {
  name: string;
  lat: number;
  long: number;
}

export class FlightRoutes {
  private _group = new THREE.Group();
  private _pulses: { mesh: THREE.Mesh; curve: THREE.CubicBezierCurve3; speed: number; progress: number }[] = [];

  private _hubs: HubLocation[] = [
    { name: 'JFK', lat: 40.6413, long: -73.7781 },
    { name: 'LHR', lat: 51.47, long: -0.4543 },
    { name: 'HND', lat: 35.5494, long: 139.7798 },
    { name: 'DXB', lat: 25.2532, long: 55.3657 },
    { name: 'SIN', lat: 1.3644, long: 103.9915 },
    { name: 'LAX', lat: 33.9416, long: -118.4085 },
    { name: 'SYD', lat: -33.9399, long: 151.1753 }
  ];

  constructor(earthRadius = 100) {
    this._group.name = 'FlightRoutesGroup';
    this._buildRoutes(earthRadius);
  }

  private _latLongToVector(lat: number, long: number, radius: number): THREE.Vector3 {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (long + 180) * (Math.PI / 180);

    const x = -(radius * Math.sin(phi) * Math.cos(theta));
    const z = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);

    return new THREE.Vector3(x, y, z);
  }

  private _buildRoutes(radius: number): void {
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.5
    });

    const pulseGeo = new THREE.SphereGeometry(1.2, 16, 16);
    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8
    });

    for (let i = 0; i < this._hubs.length; i++) {
      for (let j = i + 1; j < this._hubs.length; j++) {
        const start = this._latLongToVector(this._hubs[i].lat, this._hubs[i].long, radius);
        const end = this._latLongToVector(this._hubs[j].lat, this._hubs[j].long, radius);

        const distance = start.distanceTo(end);
        const mid = start.clone().add(end).multiplyScalar(0.5);
        const midLength = mid.length();
        mid.normalize().multiplyScalar(midLength + distance * 0.25);

        const control1 = start.clone().lerp(mid, 0.5);
        const control2 = end.clone().lerp(mid, 0.5);

        const curve = new THREE.CubicBezierCurve3(start, control1, control2, end);
        const points = curve.getPoints(50);
        const geometry = new THREE.BufferGeometry().setFromPoints(points);

        const line = new THREE.Line(geometry, lineMaterial);
        this._group.add(line);

        // Animated photon pulse along route
        const pulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
        this._group.add(pulseMesh);
        this._pulses.push({
          mesh: pulseMesh,
          curve,
          speed: 0.15 + Math.random() * 0.1,
          progress: Math.random()
        });
      }
    }
  }

  public get group(): THREE.Group {
    return this._group;
  }

  public update(delta: number, _time: number): void {
    for (const pulse of this._pulses) {
      pulse.progress = (pulse.progress + pulse.speed * delta) % 1.0;
      const pos = pulse.curve.getPoint(pulse.progress);
      pulse.mesh.position.copy(pos);
    }
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
