import { AircraftFlight } from './AircraftFlight';
import { GLOBAL_AIRPORT_HUBS } from './SplinePathGenerator';

export class FlightPool {
  private _pool: AircraftFlight[] = [];
  private _activeCount = 0;
  private _maxCapacity: number;
  private _earthRadius: number;

  constructor(maxCapacity = 1000, initialActive = 300, earthRadius = 100) {
    this._maxCapacity = maxCapacity;
    this._earthRadius = earthRadius;

    // Pre-allocate flight objects pool
    for (let i = 0; i < this._maxCapacity; i++) {
      const flight = new AircraftFlight();
      this._pool.push(flight);
    }

    this.setActiveCount(initialActive);
  }

  public setActiveCount(targetCount: number): void {
    const newCount = Math.max(0, Math.min(targetCount, this._maxCapacity));

    if (newCount > this._activeCount) {
      // Activate new flights with randomized routes & staggered progress
      const hubs = GLOBAL_AIRPORT_HUBS;
      for (let i = this._activeCount; i < newCount; i++) {
        const flight = this._pool[i];

        const originIdx = Math.floor(Math.random() * hubs.length);
        let destIdx = Math.floor(Math.random() * hubs.length);
        if (destIdx === originIdx) destIdx = (originIdx + 1) % hubs.length;

        flight.initRoute(hubs[originIdx], hubs[destIdx], this._earthRadius);
        // Stagger flight progress so planes are evenly distributed along paths
        flight.progress = Math.random() * 0.9;
        flight.updateKinematics(0, flight.baseSpeed);
      }
    }

    this._activeCount = newCount;
  }

  public get activeCount(): number {
    return this._activeCount;
  }

  public get flights(): AircraftFlight[] {
    return this._pool;
  }

  public getActiveFlights(): AircraftFlight[] {
    return this._pool.slice(0, this._activeCount);
  }

  public get maxCapacity(): number {
    return this._maxCapacity;
  }
}
