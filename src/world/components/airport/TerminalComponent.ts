import * as THREE from 'three';
import { MemoryDisposer } from '../../../engine/utils/MemoryDisposer';

export class TerminalComponent {
  private _group = new THREE.Group();
  private _roofMesh?: THREE.Mesh;
  private _roofMaterial?: THREE.MeshStandardMaterial;

  constructor() {
    this._group.name = 'AirportTerminalComponent';
    this._buildTerminal();
  }

  public get group(): THREE.Group {
    return this._group;
  }

  private _buildTerminal(): void {
    // ---------------------------------------------------------
    // Architectural Palette
    // ---------------------------------------------------------
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
    const metallicRoofMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.85, roughness: 0.2 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.65,
      roughness: 0.1,
      metalness: 0.9,
      transmission: 0.6,
      ior: 1.5
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.8 });
    const interiorFloorGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.45 });

    // Zone-specific interior materials
    const diningMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const loungeMat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 0.3 });
    const retailMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.3 });
    const securityMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 });
    const infoMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const parkingMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });

    // ---------------------------------------------------------
    // 1. Terminal Substructure & Floor Decks
    // ---------------------------------------------------------
    const baseGeo = new THREE.BoxGeometry(40, 4.5, 26);
    const baseMesh = new THREE.Mesh(baseGeo, concreteMat);
    baseMesh.position.set(22, 2.25, 0);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    this._group.add(baseMesh);

    // Multistoried Interior Floor Slabs
    for (let level = 1; level <= 3; level++) {
      const floorGeo = new THREE.BoxGeometry(39, 0.3, 25);
      const floorMesh = new THREE.Mesh(floorGeo, interiorFloorGlowMat);
      floorMesh.position.set(22, level * 2.3, 0);
      this._group.add(floorMesh);
    }

    // ---------------------------------------------------------
    // 2. 12 Interactive Architectural Interior Zone Structures
    // ---------------------------------------------------------
    // [1] Information Desk (Curved Center Podium)
    const infoPodiumGeo = new THREE.CylinderGeometry(2.2, 2.2, 1.2, 16);
    const infoPodium = new THREE.Mesh(infoPodiumGeo, infoMat);
    infoPodium.position.set(22, 5.2, 12);
    this._group.add(infoPodium);

    // [2] Security Checkpoint (X-Ray Arches)
    for (let i = -6; i <= 6; i += 4) {
      const archGeo = new THREE.BoxGeometry(2.2, 2.5, 0.4);
      const arch = new THREE.Mesh(archGeo, securityMat);
      arch.position.set(22 + i, 5.8, 6);
      this._group.add(arch);
    }

    // [3] Immigration Passport Control Booths
    for (let i = -8; i <= 8; i += 4) {
      const boothGeo = new THREE.BoxGeometry(1.8, 1.8, 2.2);
      const booth = new THREE.Mesh(boothGeo, frameMat);
      booth.position.set(22 + i, 5.4, 0);
      this._group.add(booth);
    }

    // [4] Duty Free Shops & Retail Displays
    for (let i = -6; i <= 6; i += 6) {
      const storeGeo = new THREE.BoxGeometry(4.0, 1.6, 2.8);
      const store = new THREE.Mesh(storeGeo, retailMat);
      store.position.set(22 + i, 5.3, -4);
      this._group.add(store);
    }

    // [5] Restaurants & Dining Tables
    const diningBarGeo = new THREE.BoxGeometry(7.0, 1.3, 2.2);
    const diningBar = new THREE.Mesh(diningBarGeo, diningMat);
    diningBar.position.set(14, 5.2, -6);
    this._group.add(diningBar);

    // [6] Executive Lounges & VIP Suite
    const loungeSuiteGeo = new THREE.BoxGeometry(8.0, 1.6, 6.0);
    const loungeSuite = new THREE.Mesh(loungeSuiteGeo, loungeMat);
    loungeSuite.position.set(28, 5.3, -8);
    this._group.add(loungeSuite);

    // [7] ATM Banking Kiosk
    const atmGeo = new THREE.BoxGeometry(1.6, 1.8, 1.2);
    const atm = new THREE.Mesh(atmGeo, infoMat);
    atm.position.set(32, 5.4, 8);
    this._group.add(atm);

    // [8] Restrooms Partition Suite
    const restroomGeo = new THREE.BoxGeometry(4.0, 2.0, 3.5);
    const restroom = new THREE.Mesh(restroomGeo, concreteMat);
    restroom.position.set(12, 5.5, 8);
    this._group.add(restroom);

    // [9] Multi-Story Parking Structure
    const parkingGeo = new THREE.BoxGeometry(16, 8.0, 14);
    const parking = new THREE.Mesh(parkingGeo, parkingMat);
    parking.position.set(44, 4.0, 18);
    parking.castShadow = true;
    this._group.add(parking);

    // [10] Taxi Rank Canopy Shelter
    const taxiCanopyGeo = new THREE.BoxGeometry(14, 0.3, 4.0);
    const taxiCanopy = new THREE.Mesh(taxiCanopyGeo, metallicRoofMat);
    taxiCanopy.position.set(-2, 3.2, 28);
    this._group.add(taxiCanopy);

    // Glass Curtain Wall Facades
    const facadeGeo = new THREE.BoxGeometry(39.8, 8.5, 0.2);

    const frontGlass = new THREE.Mesh(facadeGeo, glassMat);
    frontGlass.position.set(22, 5.0, 12.9);
    this._group.add(frontGlass);

    const rearGlass = new THREE.Mesh(facadeGeo, glassMat);
    rearGlass.position.set(22, 5.0, -12.9);
    this._group.add(rearGlass);

    // Structural Steel Mullions
    for (let x = 4; x <= 40; x += 4) {
      const mullionGeo = new THREE.BoxGeometry(0.35, 8.6, 0.35);
      const mullion = new THREE.Mesh(mullionGeo, frameMat);
      mullion.position.set(x, 5.0, 13.0);
      this._group.add(mullion);
    }

    // ---------------------------------------------------------
    // 3. Futuristic Canopy Roof
    // ---------------------------------------------------------
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-22, 0);
    roofShape.quadraticCurveTo(-11, 5.5, 0, 2.5);
    roofShape.quadraticCurveTo(11, 6.0, 22, 0);
    roofShape.lineTo(22, 30);
    roofShape.quadraticCurveTo(11, 36, 0, 32);
    roofShape.quadraticCurveTo(-11, 35, -22, 30);
    roofShape.closePath();

    const roofExtrudeSettings = {
      depth: 0.7,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 2,
      bevelSize: 0.4,
      bevelThickness: 0.4
    };

    const roofGeo = new THREE.ExtrudeGeometry(roofShape, roofExtrudeSettings);
    roofGeo.rotateX(Math.PI / 2);

    this._roofMaterial = metallicRoofMat.clone();
    this._roofMaterial.transparent = true;
    this._roofMesh = new THREE.Mesh(roofGeo, this._roofMaterial);
    this._roofMesh.position.set(22, 10.5, -15);
    this._roofMesh.castShadow = true;
    this._group.add(this._roofMesh);

    // Skylight Glass Atrium Ribbon
    const skylightGeo = new THREE.BoxGeometry(36, 0.2, 5);
    const skylight = new THREE.Mesh(skylightGeo, glassMat);
    skylight.position.set(22, 11.1, 0);
    this._group.add(skylight);

    // ---------------------------------------------------------
    // 4. Concourse Wings & Entrance Portico
    // ---------------------------------------------------------
    const pierGeo = new THREE.BoxGeometry(11, 5.2, 42);

    const northPier = new THREE.Mesh(pierGeo, frameMat); northPier.position.set(11, 2.6, -28); this._group.add(northPier);
    const southPier = new THREE.Mesh(pierGeo, frameMat); southPier.position.set(11, 2.6, 28); this._group.add(southPier);
  }

  public setDissolveProgress(progress: number): void {
    if (this._roofMaterial) {
      // Progress 0 = Solid metallic roof (opacity 1.0), Progress 1 = Completely disappeared translucent roof (opacity 0.05)
      this._roofMaterial.opacity = THREE.MathUtils.lerp(1.0, 0.05, progress);
    }
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
