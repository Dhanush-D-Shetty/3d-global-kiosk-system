import * as THREE from 'three';
import { MemoryDisposer } from '../../../engine/utils/MemoryDisposer';

export class LandscapeComponent {
  private _group = new THREE.Group();

  constructor() {
    this._group.name = 'AirportLandscapeComponent';
    this._buildLandscape();
  }

  public get group(): THREE.Group {
    return this._group;
  }

  private _buildLandscape(): void {
    // 1. Concrete Tarmac Apron Base Plate
    const apronGeo = new THREE.PlaneGeometry(130, 110, 32, 32);
    apronGeo.rotateX(-Math.PI / 2);

    const apronMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.85,
      metalness: 0.15,
      side: THREE.DoubleSide
    });

    const apronMesh = new THREE.Mesh(apronGeo, apronMat);
    apronMesh.position.set(0, 0, 0);
    apronMesh.receiveShadow = true;
    this._group.add(apronMesh);

    // 2. Airfield Grass Turf Patches
    const turfGeo = new THREE.PlaneGeometry(48, 98);
    turfGeo.rotateX(-Math.PI / 2);

    const turfMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.9,
      metalness: 0.05
    });

    const leftTurf = new THREE.Mesh(turfGeo, turfMat);
    leftTurf.position.set(-38, 0.05, 0);
    this._group.add(leftTurf);

    const rightTurf = new THREE.Mesh(turfGeo, turfMat);
    rightTurf.position.set(38, 0.05, 0);
    this._group.add(rightTurf);

    // 3. Blast Deflector Walls (Behind Runway thresholds)
    const blastWallGeo = new THREE.BoxGeometry(26, 2.8, 0.7);
    const blastWallMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });

    const blastWall1 = new THREE.Mesh(blastWallGeo, blastWallMat);
    blastWall1.position.set(-22, 1.4, -48);
    blastWall1.rotation.y = 0.1;
    this._group.add(blastWall1);

    const blastWall2 = new THREE.Mesh(blastWallGeo, blastWallMat);
    blastWall2.position.set(22, 1.4, -48);
    blastWall2.rotation.y = -0.1;
    this._group.add(blastWall2);

    // 4. Airfield Wind Sock Mast
    const mastGeo = new THREE.CylinderGeometry(0.1, 0.15, 6.0, 8);
    const mastMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0 });
    const mast = new THREE.Mesh(mastGeo, mastMat);
    mast.position.set(-35, 3.0, -10);
    this._group.add(mast);

    const sockGeo = new THREE.ConeGeometry(0.5, 2.2, 8);
    sockGeo.rotateX(-Math.PI / 2);
    const sockMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const sock = new THREE.Mesh(sockGeo, sockMat);
    sock.position.set(-35, 5.8, -9);
    this._group.add(sock);
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
