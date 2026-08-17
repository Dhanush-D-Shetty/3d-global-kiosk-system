import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { ProgressCallback } from '../types/engine.types';

export class AssetLoader {
  private _loadingManager: THREE.LoadingManager;
  private _gltfLoader: GLTFLoader;
  private _dracoLoader: DRACOLoader;
  private _ktx2Loader: KTX2Loader;
  private _rgbeLoader: RGBELoader;
  private _textureLoader: THREE.TextureLoader;

  constructor(renderer: THREE.WebGLRenderer, dracoPath = '/draco/', basisPath = '/basis/') {
    this._loadingManager = new THREE.LoadingManager();

    // 1. Draco Decoder Setup
    this._dracoLoader = new DRACOLoader(this._loadingManager);
    this._dracoLoader.setDecoderPath(dracoPath);

    // 2. KTX2 / Basis Universal Loader Setup
    this._ktx2Loader = new KTX2Loader(this._loadingManager);
    this._ktx2Loader.setTranscoderPath(basisPath);
    this._ktx2Loader.detectSupport(renderer);

    // 3. GLTF Loader with Draco and KTX2 decoders wired up
    this._gltfLoader = new GLTFLoader(this._loadingManager);
    this._gltfLoader.setDRACOLoader(this._dracoLoader);
    this._gltfLoader.setKTX2Loader(this._ktx2Loader);

    // 4. HDR / RGBE Loader Setup
    this._rgbeLoader = new RGBELoader(this._loadingManager);

    // 5. Standard Texture Loader
    this._textureLoader = new THREE.TextureLoader(this._loadingManager);
  }

  public loadGLTF(url: string, onProgress?: ProgressCallback): Promise<GLTF> {
    return new Promise((resolve, reject) => {
      this._gltfLoader.load(
        url,
        (gltf) => resolve(gltf),
        (event) => {
          if (onProgress && event.lengthComputable) {
            onProgress(event.loaded / event.total, event.loaded, event.total);
          }
        },
        (error) => reject(error)
      );
    });
  }

  public loadHDR(url: string, onProgress?: ProgressCallback): Promise<THREE.DataTexture> {
    return new Promise((resolve, reject) => {
      this._rgbeLoader.load(
        url,
        (texture) => resolve(texture),
        (event) => {
          if (onProgress && event.lengthComputable) {
            onProgress(event.loaded / event.total, event.loaded, event.total);
          }
        },
        (error) => reject(error)
      );
    });
  }

  public loadTexture(url: string, onProgress?: ProgressCallback): Promise<THREE.Texture> {
    return new Promise((resolve, reject) => {
      this._textureLoader.load(
        url,
        (texture) => resolve(texture),
        (event) => {
          if (onProgress && event.lengthComputable) {
            onProgress(event.loaded / event.total, event.loaded, event.total);
          }
        },
        (error) => reject(error)
      );
    });
  }

  public dispose(): void {
    this._dracoLoader.dispose();
    this._ktx2Loader.dispose();
  }
}
