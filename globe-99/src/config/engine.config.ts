export const ENGINE_CONFIG = {
  graphics: {
    maxPixelRatio: 1.5,
    shadowMapEnabled: true,
    shadowMapType: 'PCFSoft',
    toneMapping: 'ACESFilmic',
    toneMappingExposure: 1.2,
    antialias: true,
    powerPreference: 'high-performance' as WebGLPowerPreference
  },
  performance: {
    maxInstancedFlights: 5000,
    targetFrameRate: 60,
    gcThresholdMb: 500
  },
  kiosk: {
    idleTimeoutMs: 120000, // 2 mins idle reset
    screenResolution: {
      width: 2160,
      height: 3840
    }
  }
};
