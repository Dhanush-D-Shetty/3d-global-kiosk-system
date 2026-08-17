import * as THREE from 'three';
import { MemoryDisposer } from '../../engine/utils/MemoryDisposer';

export class Clouds {
  private _group = new THREE.Group();
  private _upperMesh: THREE.Mesh;
  private _lowerMesh: THREE.Mesh;

  private _upperSpeed = 0.022;
  private _lowerSpeed = 0.016;

  constructor(radius = 100, cloudsMap?: THREE.Texture) {
    this._group.name = 'EarthCloudsGroup';

    // 1. Upper Cloud Layer (High Cirrus & Weather Fronts)
    const upperGeo = new THREE.SphereGeometry(radius * 1.014, 64, 64);
    const upperMat = new THREE.MeshStandardMaterial({
      map: cloudsMap || null,
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.NormalBlending,
      roughness: 0.9,
      depthWrite: false
    });
    this._upperMesh = new THREE.Mesh(upperGeo, upperMat);
    this._upperMesh.name = 'UpperCloudsLayer';

    // 2. Lower Cloud Layer (Cumulus & Low Stratus)
    const lowerGeo = new THREE.SphereGeometry(radius * 1.008, 64, 64);
    const lowerMat = new THREE.MeshStandardMaterial({
      map: cloudsMap || null,
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.55,
      blending: THREE.NormalBlending,
      roughness: 1.0,
      depthWrite: false
    });
    this._lowerMesh = new THREE.Mesh(lowerGeo, lowerMat);
    this._lowerMesh.name = 'LowerCloudsLayer';

    this._group.add(this._lowerMesh);
    this._group.add(this._upperMesh);
  }

  public get group(): THREE.Group {
    return this._group;
  }

  public setCloudsMap(map: THREE.Texture): void {
    (this._upperMesh.material as THREE.MeshStandardMaterial).map = map;
    (this._upperMesh.material as THREE.MeshStandardMaterial).needsUpdate = true;

    (this._lowerMesh.material as THREE.MeshStandardMaterial).map = map;
    (this._lowerMesh.material as THREE.MeshStandardMaterial).needsUpdate = true;
  }

  public update(_delta: number, time: number): void {
    this._upperMesh.rotation.y = time * this._upperSpeed;
    this._lowerMesh.rotation.y = time * this._lowerSpeed + 0.5;
  }

  public dispose(): void {
    MemoryDisposer.disposeObject(this._group);
  }
}
