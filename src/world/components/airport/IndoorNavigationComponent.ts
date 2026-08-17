import * as THREE from 'three';
import { MemoryDisposer } from '../../../engine/utils/MemoryDisposer';

export interface POIMarker {
  id: string;
  label: string;
  category: string;
  icon: string;
  floor: string;
  status: string;
  description: string;
  position: THREE.Vector3;
  mesh: THREE.Group;
}

export class IndoorNavigationComponent {
  private _group = new THREE.Group();
  private _poiList: POIMarker[] = [];
  private _selectedPOI: POIMarker | null = null;
  private _pathMesh?: THREE.Mesh;
  private _pulseTexture: THREE.CanvasTexture;

  constructor() {
    this._group.name = 'AirportIndoorNavigationComponent';

    // 1. Create Arrow Chevron Canvas Texture
    this._pulseTexture = this._createArrowTexture();

    // 2. Build 12 Interactive 3D POI Pin Markers
    this._buildPOIMarkers();

    // 3. Initialize default wayfinding path to Gate B14
    this.selectPOI('poi_gate');
  }

  public get group(): THREE.Group {
    return this._group;
  }

  public get poiList(): POIMarker[] {
    return this._poiList;
  }

  public get selectedPOI(): POIMarker | null {
    return this._selectedPOI;
  }

  private _createArrowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.fillStyle = 'rgba(2, 132, 199, 0.2)';
      ctx.fillRect(0, 0, 256, 64);

      // Cyan Directional Arrow Chevrons
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.moveTo(40, 10); ctx.lineTo(90, 32); ctx.lineTo(40, 54); ctx.lineTo(60, 32); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(160, 10); ctx.lineTo(210, 32); ctx.lineTo(160, 54); ctx.lineTo(180, 32); ctx.closePath(); ctx.fill();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(8, 1);
    texture.needsUpdate = true;
    return texture;
  }

  private _buildPOIMarkers(): void {
    const pois = [
      {
        id: 'poi_restaurants',
        label: 'Runway Gourmet Bistro & Cafe',
        category: 'Dining',
        icon: '🍔',
        floor: 'Level 2 Airside Concourse',
        status: 'OPEN 24/7',
        description: 'International dining, fresh artisan coffee, and panoramic runway views.',
        pos: new THREE.Vector3(14, 5.4, -6)
      },
      {
        id: 'poi_lounges',
        label: 'Emirates Executive First Lounge',
        category: 'VIP Lounge',
        icon: '🍷',
        floor: 'Level 3 Mezzanine',
        status: 'PREMIUM ACCESS',
        description: 'Private luxury suite, chef-crafted buffet, quiet pods, and shower spa.',
        pos: new THREE.Vector3(28, 5.4, -8)
      },
      {
        id: 'poi_shops',
        label: 'Duty Free Luxury Emporium',
        category: 'Retail',
        icon: '🛍️',
        floor: 'Level 2 Central Plaza',
        status: 'TAX FREE SHOPPING',
        description: 'Designer fashion, perfumes, electronics, and local luxury souvenirs.',
        pos: new THREE.Vector3(22, 5.4, -4)
      },
      {
        id: 'poi_atm',
        label: 'Global Banking & ATM Hub',
        category: 'Financial Services',
        icon: '🏧',
        floor: 'Level 2 Departures Hall',
        status: '24/7 CASH DISPENSER',
        description: 'Multi-currency foreign exchange ATMs and international wire services.',
        pos: new THREE.Vector3(32, 5.4, 8)
      },
      {
        id: 'poi_restrooms',
        label: 'Luxury Restroom Suites & Nursery',
        category: 'Services',
        icon: '🚻',
        floor: 'Level 2 Concourse North',
        status: 'CLEAN & ACCESSIBLE',
        description: 'Touchless sanitation suites, accessible facilities, and baby care rooms.',
        pos: new THREE.Vector3(12, 5.4, 8)
      },
      {
        id: 'poi_immigration',
        label: 'Passport Control & Immigration',
        category: 'Border Control',
        icon: '🛂',
        floor: 'Level 2 International Transition',
        status: 'FAST-TRACK ACTIVE',
        description: 'Automated e-Gates and international passport verification counters.',
        pos: new THREE.Vector3(22, 5.4, 0)
      },
      {
        id: 'poi_security',
        label: 'TSA Security Screening',
        category: 'Security Checkpoint',
        icon: '🛡️',
        floor: 'Level 2 Departures Entry',
        status: 'WAIT TIME: 3 MINS',
        description: '3D CT baggage scanners and body scanners for rapid passenger processing.',
        pos: new THREE.Vector3(22, 5.4, 6)
      },
      {
        id: 'poi_gate',
        label: 'Gate B14 Boarding Stand',
        category: 'Departure Gate',
        icon: '✈️',
        floor: 'Concourse Pier A',
        status: 'BOARDING FLIGHT BA-249',
        description: 'Direct jet bridge access for widebody flights to London Heathrow.',
        pos: new THREE.Vector3(5.2, 5.6, -28)
      },
      {
        id: 'poi_info',
        label: 'Customer Service & Information',
        category: 'Concierge',
        icon: 'ℹ️',
        floor: 'Level 2 Main Entrance',
        status: 'ASSISTANCE AVAILABLE',
        description: 'Flight information, baggage assistance, and city transit guidance.',
        pos: new THREE.Vector3(22, 5.4, 12)
      },
      {
        id: 'poi_parking',
        label: 'Multi-Level Terminal Parking',
        category: 'Ground Transport',
        icon: '🅿️',
        floor: 'Terminal Deck P1-P4',
        status: '1,200 SPACES FREE',
        description: 'Covered short-stay & long-stay parking with EV charging stations.',
        pos: new THREE.Vector3(44, 4.8, 18)
      },
      {
        id: 'poi_taxi',
        label: 'Taxi & Rideshare Pickup Rank',
        category: 'Ground Transport',
        icon: '🚕',
        floor: 'Level 1 Arrivals Curb',
        status: '24/7 TAXI QUEUE',
        description: 'Official city taxis, luxury sedans, and mobile app rideshare zones.',
        pos: new THREE.Vector3(-2, 1.4, 28)
      },
      {
        id: 'poi_metro',
        label: 'APM Monorail Metro Station',
        category: 'Public Transit',
        icon: '🚆',
        floor: 'Elevated Transit Deck',
        status: 'DEPARTS EVERY 3 MINS',
        description: 'High-speed automated shuttle connecting all terminals & downtown metro lines.',
        pos: new THREE.Vector3(22, 7.5, 38)
      }
    ];

    const pinGeo = new THREE.SphereGeometry(0.65, 14, 14);
    const pinMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const ringGeo = new THREE.RingGeometry(0.85, 1.25, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });

    pois.forEach((poi) => {
      const poiGroup = new THREE.Group();
      poiGroup.name = poi.id;

      const pin = new THREE.Mesh(pinGeo, pinMat.clone());
      poiGroup.add(pin);

      const ring = new THREE.Mesh(ringGeo, ringMat.clone());
      ring.rotation.x = Math.PI / 2;
      poiGroup.add(ring);

      poiGroup.position.copy(poi.pos);
      this._group.add(poiGroup);

      this._poiList.push({
        id: poi.id,
        label: poi.label,
        category: poi.category,
        icon: poi.icon,
        floor: poi.floor,
        status: poi.status,
        description: poi.description,
        position: poi.pos,
        mesh: poiGroup
      });
    });
  }

  /**
   * Selects a POI area by ID and generates a 3D holographic guidance path tube to it
   */
  public selectPOI(poiId: string): POIMarker | null {
    const target = this._poiList.find((p) => p.id === poiId) || this._poiList[0];
    this._selectedPOI = target;

    // Reset styles on all markers
    this._poiList.forEach((p) => {
      const pin = p.mesh.children[0] as THREE.Mesh;
      const pinMat = pin.material as THREE.MeshBasicMaterial;
      const ring = p.mesh.children[1] as THREE.Mesh;
      const ringMat = ring.material as THREE.MeshBasicMaterial;

      if (p.id === target.id) {
        pinMat.color.setHex(0x22c55e); // Emerald highlight for selected POI
        ringMat.color.setHex(0x22c55e);
        p.mesh.scale.set(1.4, 1.4, 1.4);
      } else {
        pinMat.color.setHex(0x38bdf8);
        ringMat.color.setHex(0x38bdf8);
        p.mesh.scale.set(1.0, 1.0, 1.0);
      }
    });

    // Rebuild 3D Holographic Tube Path connecting Terminal Entrance to selected POI
    this._buildPathTo(target.position);

    return target;
  }

  private _buildPathTo(targetPos: THREE.Vector3): void {
    if (this._pathMesh) {
      this._group.remove(this._pathMesh);
      MemoryDisposer.disposeObject(this._pathMesh);
    }

    const startPos = new THREE.Vector3(22, 2.4, 16); // Terminal Entrance
    const midPos1 = new THREE.Vector3(22, 2.4, 10);
    const midPos2 = new THREE.Vector3(
      THREE.MathUtils.lerp(22, targetPos.x, 0.5),
      2.4,
      THREE.MathUtils.lerp(10, targetPos.z, 0.5)
    );

    const pathPoints = [startPos, midPos1, midPos2, targetPos.clone().sub(new THREE.Vector3(0, 2.0, 0))];
    const curve = new THREE.CatmullRomCurve3(pathPoints, false, 'centripetal', 0.5);
    const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.45, 12, false);

    const tubeMat = new THREE.MeshBasicMaterial({
      map: this._pulseTexture,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });

    this._pathMesh = new THREE.Mesh(tubeGeo, tubeMat);
    this._group.add(this._pathMesh);
  }

  /**
   * Raycast check against 3D POI markers to detect click/tap selection
   */
  public getPOIFromRay(ray: THREE.Ray): POIMarker | null {
    let closestPOI: POIMarker | null = null;
    let closestDist = Infinity;

    this._poiList.forEach((poi) => {
      const worldPos = poi.mesh.getWorldPosition(new THREE.Vector3());
      const dist = ray.distanceToPoint(worldPos);
      if (dist < 4.0 && dist < closestDist) {
        closestDist = dist;
        closestPOI = poi;
      }
    });

    return closestPOI;
  }

  public update(delta: number, time: number): void {
    // Scroll arrow texture along holographic path tube
    if (this._pulseTexture) {
      this._pulseTexture.offset.x -= delta * 1.5;
    }

    // Pulse POI pin rings
    const pulseScale = 1.0 + Math.sin(time * 5.0) * 0.25;
    this._poiList.forEach((poi) => {
      if (this._selectedPOI && poi.id === this._selectedPOI.id) {
        poi.mesh.scale.set(1.3 + pulseScale * 0.2, 1.3 + pulseScale * 0.2, 1.3 + pulseScale * 0.2);
      } else {
        poi.mesh.scale.set(1.0, 1.0, 1.0);
      }
    });
  }

  public dispose(): void {
    if (this._pulseTexture) this._pulseTexture.dispose();
    MemoryDisposer.disposeObject(this._group);
  }
}
