import * as THREE from 'three';
import { MemoryDisposer } from '../../../engine/utils/MemoryDisposer';

export class RunwayComponent {
  private _group = new THREE.Group();
  private _rabbitLamps: THREE.Mesh[] = [];
  private _strobeTimer = 0;
  private _activeStrobeIndex = 0;

  constructor() {
    this._group.name = 'AirportRunwayComponent';
    this._buildRunways();
  }

  public get group(): THREE.Group {
    return this._group;
  }

  private _buildRunways(): void {
    // ---------------------------------------------------------
    // 1. Primary & Secondary Runway Asphalt Surfaces
    // ---------------------------------------------------------
    const asphaltMat = new THREE.MeshStandardMaterial({
      color: 0x0c1322,
      roughness: 0.85,
      metalness: 0.15
    });

    // Primary Runway 09L / 27R (North-South main axis)
    const primaryGeo = new THREE.PlaneGeometry(18, 110);
    primaryGeo.rotateX(-Math.PI / 2);
    const primaryRunway = new THREE.Mesh(primaryGeo, asphaltMat);
    primaryRunway.position.set(-22, 0.1, 0);
    primaryRunway.receiveShadow = true;
    this._group.add(primaryRunway);

    // Secondary Cross Runway 04 / 22 (Diagonal axis)
    const crossGeo = new THREE.PlaneGeometry(16, 95);
    crossGeo.rotateX(-Math.PI / 2);
    const crossRunway = new THREE.Mesh(crossGeo, asphaltMat);
    crossRunway.position.set(18, 0.1, -10);
    crossRunway.rotation.y = Math.PI / 3.5;
    crossRunway.receiveShadow = true;
    this._group.add(crossRunway);

    // ---------------------------------------------------------
    // 2. High-Precision Runway Surface Markings
    // ---------------------------------------------------------
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const yellowMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

    // Primary Threshold Piano Keys (12 Stripes on each threshold end)
    for (let i = -7.5; i <= 7.5; i += 1.4) {
      const stripeGeo = new THREE.PlaneGeometry(0.9, 7.5);
      stripeGeo.rotateX(-Math.PI / 2);

      // North Threshold 09L
      const northKey = new THREE.Mesh(stripeGeo, whiteMat);
      northKey.position.set(-22 + i, 0.12, -49);
      this._group.add(northKey);

      // South Threshold 27R
      const southKey = new THREE.Mesh(stripeGeo, whiteMat);
      southKey.position.set(-22 + i, 0.12, 49);
      this._group.add(southKey);
    }

    // Touchdown Zone & Aiming Point Markings
    for (let z = -38; z <= -26; z += 6) {
      const barGeo = new THREE.PlaneGeometry(2.5, 4.0);
      barGeo.rotateX(-Math.PI / 2);

      const barLeft = new THREE.Mesh(barGeo, whiteMat);
      barLeft.position.set(-26.5, 0.12, z);
      this._group.add(barLeft);

      const barRight = new THREE.Mesh(barGeo, whiteMat);
      barRight.position.set(-17.5, 0.12, z);
      this._group.add(barRight);
    }

    // Centerline Dashes along Primary Runway
    for (let z = -44; z <= 44; z += 9) {
      const dashGeo = new THREE.PlaneGeometry(0.7, 5.0);
      dashGeo.rotateX(-Math.PI / 2);
      const dash = new THREE.Mesh(dashGeo, whiteMat);
      dash.position.set(-22, 0.12, z);
      this._group.add(dash);
    }

    // Blast Pad Yellow Chevron Markings (Overrun areas)
    for (let z = -52; z >= -56; z -= 1.8) {
      const chevronGeo = new THREE.PlaneGeometry(12, 0.6);
      chevronGeo.rotateX(-Math.PI / 2);
      const chevron = new THREE.Mesh(chevronGeo, yellowMat);
      chevron.position.set(-22, 0.12, z);
      this._group.add(chevron);
    }

    // ---------------------------------------------------------
    // 3. Approach Light System (ALS) Stanchions & "Rabbit" Strobes
    // ---------------------------------------------------------
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.3 });
    const rabbitOffMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
    const rabbitGeo = new THREE.SphereGeometry(0.35, 10, 10);

    for (let i = 0; i < 10; i++) {
      const zPos = -52 - i * 4.5;

      // Stanchion Tower
      const postGeo = new THREE.CylinderGeometry(0.15, 0.2, 3.0 + i * 0.4, 8);
      const post = new THREE.Mesh(postGeo, metalMat);
      post.position.set(-22, (1.5 + i * 0.2), zPos);
      this._group.add(post);

      // Sequential Flasher Lamp (Rabbit Light)
      const lamp = new THREE.Mesh(rabbitGeo, rabbitOffMat.clone());
      lamp.position.set(-22, (3.2 + i * 0.4), zPos);
      this._group.add(lamp);
      this._rabbitLamps.push(lamp);
    }

    // ---------------------------------------------------------
    // 4. Precision Approach Path Indicators (PAPI 4-Light Rigs)
    // ---------------------------------------------------------
    const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const whiteGlowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const papiBoxGeo = new THREE.BoxGeometry(0.6, 0.8, 0.6);

    for (let i = 0; i < 4; i++) {
      const box = new THREE.Mesh(papiBoxGeo, metalMat);
      box.position.set(-34, 0.4, -40 + i * 1.5);
      this._group.add(box);

      // 2 Red (too low), 2 White (on glidepath)
      const lampMat = i < 2 ? redMat : whiteGlowMat;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), lampMat);
      lamp.position.set(-34, 0.9, -40 + i * 1.5);
      this._group.add(lamp);
    }

    // ---------------------------------------------------------
    // 5. Embedded High-Intensity Threshold & Edge Lights
    // ---------------------------------------------------------
    const greenLightMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const redLightMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const whiteEdgeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    // Green Threshold Approach Bar & Red End Bar
    for (let x = -8.5; x <= 8.5; x += 1.7) {
      const gLight = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), greenLightMat);
      gLight.position.set(-22 + x, 0.2, -50);
      this._group.add(gLight);

      const rLight = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), redLightMat);
      rLight.position.set(-22 + x, 0.2, 50);
      this._group.add(rLight);
    }

    // Runway Edge Lights (Elevated White Fixtures)
    for (let z = -48; z <= 48; z += 8) {
      const leftEdge = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), whiteEdgeMat);
      leftEdge.position.set(-31.2, 0.25, z);
      this._group.add(leftEdge);

      const rightEdge = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), whiteEdgeMat);
      rightEdge.position.set(-12.8, 0.25, z);
      this._group.add(rightEdge);
    }
  }

  public update(delta: number): void {
    // Animate Sequential "Running Rabbit" Flasher Lights
    this._strobeTimer += delta * 18.0;
    const newIndex = Math.floor(this._strobeTimer) % this._rabbitLamps.length;

    if (newIndex !== this._activeStrobeIndex) {
      // Reset previous lamp
      const prevMat = this._rabbitLamps[this._activeStrobeIndex].material as THREE.MeshBasicMaterial;
      prevMat.color.setHex(0x334155);

      // Flash active lamp
      this._activeStrobeIndex = newIndex;
      const activeMat = this._rabbitLamps[this._activeStrobeIndex].material as THREE.MeshBasicMaterial;
      activeMat.color.setHex(0xffffff);
    }
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
