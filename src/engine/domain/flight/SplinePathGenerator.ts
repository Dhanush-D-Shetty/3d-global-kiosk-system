import * as THREE from 'three';

export interface AirportHub {
  code: string;
  name: string;
  city: string;
  lat: number;
  long: number;
}

export const GLOBAL_AIRPORT_HUBS: AirportHub[] = [
  { code: 'JFK', name: 'John F. Kennedy Intl', city: 'New York', lat: 40.6413, long: -73.7781 },
  { code: 'LHR', name: 'Heathrow Airport', city: 'London', lat: 51.47, long: -0.4543 },
  { code: 'HND', name: 'Tokyo Haneda', city: 'Tokyo', lat: 35.5494, long: 139.7798 },
  { code: 'DXB', name: 'Dubai Intl', city: 'Dubai', lat: 25.2532, long: 55.3657 },
  { code: 'SIN', name: 'Singapore Changi', city: 'Singapore', lat: 1.3644, long: 103.9915 },
  { code: 'LAX', name: 'Los Angeles Intl', city: 'Los Angeles', lat: 33.9416, long: -118.4085 },
  { code: 'SYD', name: 'Sydney Kingsford Smith', city: 'Sydney', lat: -33.9399, long: 151.1753 },
  { code: 'SFO', name: 'San Francisco Intl', city: 'San Francisco', lat: 37.6213, long: -122.3790 },
  { code: 'CDG', name: 'Charles de Gaulle', city: 'Paris', lat: 49.0097, long: 2.5479 },
  { code: 'FRA', name: 'Frankfurt Airport', city: 'Frankfurt', lat: 50.0379, long: 8.5622 },
  { code: 'HKG', name: 'Hong Kong Intl', city: 'Hong Kong', lat: 22.3080, long: 113.9185 },
  { code: 'ICN', name: 'Incheon Intl', city: 'Seoul', lat: 37.4602, long: 126.4407 },
  { code: 'BNE', name: 'Brisbane Airport', city: 'Brisbane', lat: -27.3842, long: 153.1175 },
  { code: 'GRU', name: 'São Paulo Guarulhos', city: 'São Paulo', lat: -23.4356, long: -46.4731 },
  { code: 'ORD', name: 'O\'Hare Intl', city: 'Chicago', lat: 41.9742, long: -87.9073 }
];

export interface FlightPathData {
  curve: THREE.CatmullRomCurve3;
  origin: AirportHub;
  destination: AirportHub;
  cruiseAltitude: number;
  totalDistance: number;
}

export class SplinePathGenerator {
  public static latLongToVector3(lat: number, long: number, radius: number, target = new THREE.Vector3()): THREE.Vector3 {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (long + 180) * (Math.PI / 180);

    const x = -(radius * Math.sin(phi) * Math.cos(theta));
    const z = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);

    return target.set(x, y, z);
  }

  public static slerpVector3(v1: THREE.Vector3, v2: THREE.Vector3, t: number, target = new THREE.Vector3()): THREE.Vector3 {
    const dot = THREE.MathUtils.clamp(v1.dot(v2), -1, 1);
    if (dot > 0.9995) {
      return target.copy(v1).lerp(v2, t).normalize();
    }
    const theta = Math.acos(dot) * t;
    const relative = v2.clone().sub(v1.clone().multiplyScalar(dot)).normalize();
    return target.copy(v1).multiplyScalar(Math.cos(theta)).add(relative.multiplyScalar(Math.sin(theta)));
  }

  public static createFlightPath(
    origin: AirportHub,
    destination: AirportHub,
    earthRadius = 100,
    cruiseAltitude = 6.5
  ): FlightPathData {
    const startGround = this.latLongToVector3(origin.lat, origin.long, earthRadius);
    const endGround = this.latLongToVector3(destination.lat, destination.long, earthRadius);

    const straightDist = startGround.distanceTo(endGround);
    const totalArcDist = Math.acos(
      THREE.MathUtils.clamp(
        startGround.clone().normalize().dot(endGround.clone().normalize()),
        -1,
        1
      )
    ) * earthRadius;

    const numPoints = 16;
    const points: THREE.Vector3[] = [];

    const startNorm = startGround.clone().normalize();
    const endNorm = endGround.clone().normalize();

    // Spherical linear interpolation vector on unit sphere
    for (let i = 0; i <= numPoints; i++) {
      const t = i / numPoints;

      const currentNorm = SplinePathGenerator.slerpVector3(startNorm, endNorm, t);

      // Compute altitude profile
      // Takeoff climb (0 to 0.15), Cruise (0.15 to 0.85), Descent glide (0.85 to 1.0)
      let altOffset = 0;
      if (t < 0.15) {
        // Smooth takeoff climb curve
        const climbProgress = t / 0.15;
        altOffset = Math.sin((climbProgress * Math.PI) / 2) * cruiseAltitude;
      } else if (t > 0.85) {
        // Smooth descent glide curve
        const descentProgress = (1.0 - t) / 0.15;
        altOffset = Math.sin((descentProgress * Math.PI) / 2) * cruiseAltitude;
      } else {
        // Cruising altitude with slight parabolic arc variation over long distances
        const midProgress = (t - 0.15) / 0.7;
        const midParabola = Math.sin(midProgress * Math.PI) * (straightDist * 0.02);
        altOffset = cruiseAltitude + midParabola;
      }

      const point = currentNorm.multiplyScalar(earthRadius + altOffset);
      points.push(point);
    }

    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5);

    return {
      curve,
      origin,
      destination,
      cruiseAltitude,
      totalDistance: totalArcDist
    };
  }

  public static calculateCurvature(
    curve: THREE.CatmullRomCurve3,
    t: number,
    deltaT = 0.01
  ): number {
    const tPrev = Math.max(0, t - deltaT);
    const tNext = Math.min(1, t + deltaT);

    const tang1 = curve.getTangentAt(tPrev);
    const tang2 = curve.getTangentAt(tNext);

    const angle = tang1.angleTo(tang2);
    const pathSegmentLen = curve.getPointAt(tNext).distanceTo(curve.getPointAt(tPrev));

    return pathSegmentLen > 0.0001 ? angle / pathSegmentLen : 0;
  }
}
