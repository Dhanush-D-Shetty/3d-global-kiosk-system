import * as THREE from 'three';
import { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { AssetLoader } from './AssetLoader';
import { MemoryDisposer } from '../utils/MemoryDisposer';
import { ProgressCallback } from '../types/engine.types';

export class ResourceManager {
  private _loader: AssetLoader;
  private _textures = new Map<string, THREE.Texture>();
  private _gltfs = new Map<string, GLTF>();
  private _hdrTextures = new Map<string, THREE.DataTexture>();

  constructor(loader: AssetLoader) {
    this._loader = loader;
  }

  public async getOrLoadTexture(id: string, url: string, onProgress?: ProgressCallback): Promise<THREE.Texture> {
    if (this._textures.has(id)) {
      return this._textures.get(id)!;
    }
    const texture = await this._loader.loadTexture(url, onProgress);
    this._textures.set(id, texture);
    return texture;
  }

  public async getOrLoadGLTF(id: string, url: string, onProgress?: ProgressCallback): Promise<GLTF> {
    if (this._gltfs.has(id)) {
      return this._gltfs.get(id)!;
    }
    const gltf = await this._loader.loadGLTF(url, onProgress);
    this._gltfs.set(id, gltf);
    return gltf;
  }

  public async getOrLoadHDR(id: string, url: string, onProgress?: ProgressCallback): Promise<THREE.DataTexture> {
    if (this._hdrTextures.has(id)) {
      return this._hdrTextures.get(id)!;
    }
    const hdr = await this._loader.loadHDR(url, onProgress);
    this._hdrTextures.set(id, hdr);
    return hdr;
  }

  public getTexture(id: string): THREE.Texture | undefined {
    return this._textures.get(id);
  }

  public getGLTF(id: string): GLTF | undefined {
    return this._gltfs.get(id);
  }

  public getHDR(id: string): THREE.DataTexture | undefined {
    return this._hdrTextures.get(id);
  }

  public dispose(): void {
    this._textures.forEach((texture) => texture.dispose());
    this._textures.clear();

    this._hdrTextures.forEach((hdr) => hdr.dispose());
    this._hdrTextures.clear();

    this._gltfs.forEach((gltf) => MemoryDisposer.disposeObject(gltf.scene));
    this._gltfs.clear();

    this._loader.dispose();
  }
}
