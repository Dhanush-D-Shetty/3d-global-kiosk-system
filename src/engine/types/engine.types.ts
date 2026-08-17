import * as THREE from 'three';

export interface PostProcessingConfig {
  enabled: boolean;
  bloom: {
    enabled: boolean;
    strength: number;
    radius: number;
    threshold: number;
  };
  toneMapping: THREE.ToneMapping;
  exposure: number;
}

export interface EngineConfig {
  graphics: {
    antialias: boolean;
    alpha: boolean;
    maxPixelRatio: number;
    shadows: boolean;
    shadowMapType: THREE.ShadowMapType;
    powerPreference: WebGLPowerPreference;
  };
  postProcessing: PostProcessingConfig;
  controls: {
    enableOrbitControls: boolean;
    enableDamping: boolean;
    dampingFactor: number;
    maxPolarAngle?: number;
    minDistance?: number;
    maxDistance?: number;
  };
  performance: {
    showStats: boolean;
    targetFps: number;
  };
  decoders: {
    dracoPath: string;
    basisPath: string;
  };
}

export type AssetType = 'gltf' | 'hdr' | 'texture' | 'audio' | 'ktx2';

export interface LoadAssetTask {
  id: string;
  url: string;
  type: AssetType;
}

export interface ProgressCallback {
  (progress: number, loaded: number, total: number): void;
}
