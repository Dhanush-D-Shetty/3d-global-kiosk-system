import * as THREE from 'three';

// Fast 3D Simplex Noise implementation for procedural globe texturing
class SimplexNoise {
  private p: Uint8Array;
  private perm: Uint8Array;
  private permMod12: Uint8Array;

  private G3 = 1.0 / 6.0;
  private F3 = 1.0 / 3.0;

  private grad3 = new Float32Array([
    1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0,
    1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1,
    0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1
  ]);

  constructor(seed = 9999) {
    this.p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      this.p[i] = Math.floor((Math.sin(i + seed) * 10000) % 256);
      if (this.p[i] < 0) this.p[i] += 256;
    }
    this.perm = new Uint8Array(512);
    this.permMod12 = new Uint8Array(512);
    for (let i = 0; i < 512; i++) {
      this.perm[i] = this.p[i & 255];
      this.permMod12[i] = this.perm[i] % 12;
    }
  }

  public noise3D(xin: number, yin: number, zin: number): number {
    let n0 = 0, n1 = 0, n2 = 0, n3 = 0;
    const s = (xin + yin + zin) * this.F3;
    const i = Math.floor(xin + s);
    const j = Math.floor(yin + s);
    const k = Math.floor(zin + s);
    const t = (i + j + k) * this.G3;
    const X0 = i - t;
    const Y0 = j - t;
    const Z0 = k - t;
    const x0 = xin - X0;
    const y0 = yin - Y0;
    const z0 = zin - Z0;

    let i1: number, j1: number, k1: number;
    let i2: number, j2: number, k2: number;
    if (x0 >= y0) {
      if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
      else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
      else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
    } else {
      if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
      else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
      else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
    }

    const x1 = x0 - i1 + this.G3;
    const y1 = y0 - j1 + this.G3;
    const z1 = z0 - k1 + this.G3;
    const x2 = x0 - i2 + 2.0 * this.G3;
    const y2 = y0 - j2 + 2.0 * this.G3;
    const z2 = z0 - k2 + 2.0 * this.G3;
    const x3 = x0 - 1.0 + 3.0 * this.G3;
    const y3 = y0 - 1.0 + 3.0 * this.G3;
    const z3 = z0 - 1.0 + 3.0 * this.G3;

    const ii = i & 255;
    const jj = j & 255;
    const kk = k & 255;

    let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
    if (t0 > 0) {
      const gi0 = this.permMod12[ii + this.perm[jj + this.perm[kk]]] * 3;
      t0 *= t0;
      n0 = t0 * t0 * (this.grad3[gi0] * x0 + this.grad3[gi0 + 1] * y0 + this.grad3[gi0 + 2] * z0);
    }
    let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
    if (t1 > 0) {
      const gi1 = this.permMod12[ii + i1 + this.perm[jj + j1 + this.perm[kk + k1]]] * 3;
      t1 *= t1;
      n1 = t1 * t1 * (this.grad3[gi1] * x1 + this.grad3[gi1 + 1] * y1 + this.grad3[gi1 + 2] * z1);
    }
    let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
    if (t2 > 0) {
      const gi2 = this.permMod12[ii + i2 + this.perm[jj + j2 + this.perm[kk + k2]]] * 3;
      t2 *= t2;
      n2 = t2 * t2 * (this.grad3[gi2] * x2 + this.grad3[gi2 + 1] * y2 + this.grad3[gi2 + 2] * z2);
    }
    let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
    if (t3 > 0) {
      const gi3 = this.permMod12[ii + 1 + this.perm[jj + 1 + this.perm[kk + 1]]] * 3;
      t3 *= t3;
      n3 = t3 * t3 * (this.grad3[gi3] * x3 + this.grad3[gi3 + 1] * y3 + this.grad3[gi3 + 2] * z3);
    }
    return 32.0 * (n0 + n1 + n2 + n3);
  }

  public fbm(x: number, y: number, z: number, octaves = 6, persistence = 0.5): number {
    let total = 0;
    let frequency = 1;
    let amplitude = 1;
    let maxValue = 0;
    for (let i = 0; i < octaves; i++) {
      total += this.noise3D(x * frequency, y * frequency, z * frequency) * amplitude;
      maxValue += amplitude;
      amplitude *= persistence;
      frequency *= 2;
    }
    return total / maxValue;
  }
}

export interface EarthTextures {
  dayMap: THREE.CanvasTexture;
  nightMap: THREE.CanvasTexture;
  specularMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  cloudsMap: THREE.CanvasTexture;
}

export class EarthTextureGenerator {
  private static _simplex = new SimplexNoise(8888);

  // Real Earth city clusters for night lights (compact, crisp radii)
  private static _cityClusters = [
    { lat: 40.7, long: -74.0, radius: 6.0, density: 1.6 }, // Boston to Washington Megalopolis
    { lat: 34.0, long: -118.0, radius: 5.0, density: 1.4 },// California Coast (LA / SF)
    { lat: 41.8, long: -87.6, radius: 4.5, density: 1.3 }, // Chicago / Great Lakes
    { lat: 51.5, long: -0.1, radius: 7.0, density: 1.7 },  // London / UK & Western Europe
    { lat: 48.8, long: 2.3, radius: 6.0, density: 1.6 },   // Paris & Central Europe
    { lat: 41.9, long: 12.5, radius: 5.0, density: 1.3 },  // Italy & Mediterranean
    { lat: 55.7, long: 37.6, radius: 4.5, density: 1.3 },  // Moscow / Eastern Europe
    { lat: 35.6, long: 139.7, radius: 6.5, density: 1.8 }, // Tokyo / Japan
    { lat: 31.2, long: 121.4, radius: 7.0, density: 1.7 }, // Shanghai & Yangtze Delta
    { lat: 23.1, long: 113.2, radius: 6.0, density: 1.7 }, // Pearl River Delta (HK / Guangzhou)
    { lat: 37.5, long: 126.9, radius: 4.5, density: 1.5 }, // Seoul / Korea
    { lat: 28.6, long: 77.2, radius: 6.5, density: 1.6 },  // Northern India / Delhi
    { lat: 19.0, long: 72.8, radius: 5.5, density: 1.5 },  // Mumbai & West India
    { lat: 13.0, long: 80.2, radius: 5.0, density: 1.4 },  // South India (Chennai/Bengaluru)
    { lat: 25.2, long: 55.3, radius: 4.5, density: 1.5 },  // Dubai & Gulf Coast
    { lat: 30.0, long: 31.2, radius: 4.5, density: 1.5 },  // Cairo & Nile Delta
    { lat: -23.5, long: -46.6, radius: 5.5, density: 1.4 },// Sao Paulo / Rio
    { lat: -34.6, long: -58.3, radius: 4.5, density: 1.2 },// Buenos Aires
    { lat: -33.8, long: 151.2, radius: 4.5, density: 1.3 },// Sydney / Melbourne
    { lat: 1.3, long: 103.8, radius: 4.0, density: 1.5 },  // Singapore / Malaysia
    { lat: 14.6, long: 121.0, radius: 4.5, density: 1.4 }, // Manila / Philippines
    { lat: 13.7, long: 100.5, radius: 4.5, density: 1.4 }  // Bangkok / Thailand
  ];

  public static generateAll(width = 2048, height = 1024): EarthTextures {
    const dayCanvas = document.createElement('canvas');
    dayCanvas.width = width;
    dayCanvas.height = height;
    const dayCtx = dayCanvas.getContext('2d')!;

    const nightCanvas = document.createElement('canvas');
    nightCanvas.width = width;
    nightCanvas.height = height;
    const nightCtx = nightCanvas.getContext('2d')!;

    const specCanvas = document.createElement('canvas');
    specCanvas.width = width;
    specCanvas.height = height;
    const specCtx = specCanvas.getContext('2d')!;

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = width;
    bumpCanvas.height = height;
    const bumpCtx = bumpCanvas.getContext('2d')!;

    const cloudCanvas = document.createElement('canvas');
    cloudCanvas.width = width;
    cloudCanvas.height = height;
    const cloudCtx = cloudCanvas.getContext('2d')!;

    const dayImg = dayCtx.createImageData(width, height);
    const nightImg = nightCtx.createImageData(width, height);
    const specImg = specCtx.createImageData(width, height);
    const bumpImg = bumpCtx.createImageData(width, height);
    const cloudImg = cloudCtx.createImageData(width, height);

    const dData = dayImg.data;
    const nData = nightImg.data;
    const sData = specImg.data;
    const bData = bumpImg.data;
    const cData = cloudImg.data;

    const noise = this._simplex;

    // Helper for landmass ellipse math
    const landShape = (lat: number, long: number, cLat: number, cLong: number, rLat: number, rLong: number, weight = 1.0) => {
      let dLat = (lat - cLat) / rLat;
      let dLong = (long - cLong) / rLong;
      if (dLong > 180 / rLong) dLong -= 360 / rLong;
      if (dLong < -180 / rLong) dLong += 360 / rLong;
      const distSq = dLat * dLat + dLong * dLong;
      return distSq < 3.0 ? Math.exp(-distSq * 1.25) * weight : 0;
    };

    // Helper for sea cutout math
    const seaCutout = (lat: number, long: number, cLat: number, cLong: number, rLat: number, rLong: number, strength = 1.0) => {
      let dLat = (lat - cLat) / rLat;
      let dLong = (long - cLong) / rLong;
      if (dLong > 180 / rLong) dLong -= 360 / rLong;
      if (dLong < -180 / rLong) dLong += 360 / rLong;
      const distSq = dLat * dLat + dLong * dLong;
      return distSq < 2.0 ? Math.exp(-distSq * 2.2) * strength : 0;
    };

    for (let y = 0; y < height; y++) {
      const lat = 90 - (y / height) * 180;
      const phi = (90 - lat) * (Math.PI / 180);

      for (let x = 0; x < width; x++) {
        const long = (x / width) * 360 - 180;
        const theta = (long + 180) * (Math.PI / 180);

        const nx = Math.sin(phi) * Math.cos(theta);
        const ny = Math.cos(phi);
        const nz = Math.sin(phi) * Math.sin(theta);

        // ----------------------------------------------------
        // 1. REAL EARTH GEOGRAPHY LAND ELEVATION MATH
        // ----------------------------------------------------
        let land = -0.58;

        if (lat < -60) {
          const d = (-60 - lat) / 30;
          land = Math.max(land, d * 1.2 + noise.fbm(nx * 3, ny * 3, nz * 3) * 0.3);
        } else {
          // North America
          land += landShape(lat, long, 48, -100, 26, 36, 1.25);
          land += landShape(lat, long, 64, -135, 16, 32, 1.15);
          land += landShape(lat, long, 25, -102, 12, 14, 1.0);
          // South America
          land += landShape(lat, long, -15, -60, 32, 18, 1.3);
          // Europe
          land += landShape(lat, long, 54, 15, 16, 24, 1.2);
          // North / Central Asia & Siberia
          land += landShape(lat, long, 55, 85, 26, 55, 1.35);
          // East Asia / China
          land += landShape(lat, long, 32, 105, 20, 28, 1.25);
          // Indian Subcontinent
          land += landShape(lat, long, 20, 78, 15, 15, 1.2);
          // Africa
          land += landShape(lat, long, 6, 20, 30, 24, 1.35);
          // Arabian Peninsula
          land += landShape(lat, long, 24, 45, 12, 14, 1.15);
          // Australia
          land += landShape(lat, long, -24, 134, 16, 20, 1.25);
          // Greenland
          land += landShape(lat, long, 72, -40, 14, 20, 1.15);

          // Major Islands
          land += landShape(lat, long, 36, 138, 7, 6, 0.95);
          land += landShape(lat, long, 54, -2, 6, 6, 0.95);
          land += landShape(lat, long, -2, 115, 10, 22, 1.0);
          land += landShape(lat, long, 13, 122, 6, 6, 0.9);
          land += landShape(lat, long, -19, 47, 9, 5, 0.9);
          land += landShape(lat, long, -41, 174, 8, 6, 0.9);
          land += landShape(lat, long, 21, -78, 6, 8, 0.85);

          // Sea Cutouts
          let sea = 0;
          sea += seaCutout(lat, long, 25, -90, 8, 12, 1.1);
          sea += seaCutout(lat, long, 60, -85, 12, 14, 1.15);
          sea += seaCutout(lat, long, 36, 18, 6, 18, 1.25);
          sea += seaCutout(lat, long, 20, 38, 9, 4, 1.2);
          sea += seaCutout(lat, long, 43, 35, 4, 8, 1.15);
          sea += seaCutout(lat, long, 58, 20, 6, 8, 1.15);
          sea += seaCutout(lat, long, 26, 52, 4, 6, 1.1);
          sea += seaCutout(lat, long, 42, 51, 6, 5, 1.1);

          land -= sea;
        }

        const nValue = noise.fbm(nx * 2.6, ny * 2.6, nz * 2.6, 6, 0.52);
        const detailNoise = noise.fbm(nx * 10.0, ny * 10.0, nz * 10.0, 4, 0.5) * 0.18;
        const landElevation = land + nValue * 0.55 + detailNoise;

        const pixelIdx = (y * width + x) * 4;

        // ----------------------------------------------------
        // A. DAY MAP & SPECULAR & BUMP & NIGHT MAP
        // ----------------------------------------------------
        if (landElevation <= 0.0) {
          // OCEAN
          const shallow = Math.max(0, 1.0 - Math.abs(landElevation) * 8.0);
          
          const r = Math.floor(3 + shallow * 12);
          const g = Math.floor(12 + shallow * 125);
          const b = Math.floor(34 + shallow * 110);

          dData[pixelIdx] = r;
          dData[pixelIdx + 1] = g;
          dData[pixelIdx + 2] = b;
          dData[pixelIdx + 3] = 255;

          // Ocean Specular
          sData[pixelIdx] = 230;
          sData[pixelIdx + 1] = 230;
          sData[pixelIdx + 2] = 230;
          sData[pixelIdx + 3] = 255;

          bData[pixelIdx] = 0;
          bData[pixelIdx + 1] = 0;
          bData[pixelIdx + 2] = 0;
          bData[pixelIdx + 3] = 255;

          // Ocean Night = Pitch Black (No lights on water)
          nData[pixelIdx] = 0;
          nData[pixelIdx + 1] = 0;
          nData[pixelIdx + 2] = 0;
          nData[pixelIdx + 3] = 255;
        } else {
          // LAND
          let r = 34, g = 85, b = 38;
          const absLat = Math.abs(lat);
          const dryNoise = noise.noise3D(nx * 4.5, ny * 4.5, nz * 4.5);

          if (absLat > 62 || (absLat > 52 && landElevation > 0.35)) {
            r = 241; g = 245; b = 249;
          } else if (landElevation > 0.38) {
            const m = (landElevation - 0.38) * 3.5;
            r = Math.floor(92 + m * 95);
            g = Math.floor(84 + m * 95);
            b = Math.floor(75 + m * 95);
          } else if ((absLat > 12 && absLat < 34 && dryNoise > -0.12) || (absLat >= 34 && absLat < 48 && dryNoise > 0.22)) {
            r = 196; g = 156; b = 72;
          } else if (absLat < 14) {
            r = 21; g = 71; b = 38;
          } else {
            r = Math.floor(44 + landElevation * 35);
            g = Math.floor(94 + landElevation * 45);
            b = Math.floor(46 + landElevation * 20);
          }

          if (landElevation < 0.035) {
            r = 190; g = 165; b = 110;
          }

          dData[pixelIdx] = Math.min(255, r);
          dData[pixelIdx + 1] = Math.min(255, g);
          dData[pixelIdx + 2] = Math.min(255, b);
          dData[pixelIdx + 3] = 255;

          sData[pixelIdx] = 12;
          sData[pixelIdx + 1] = 12;
          sData[pixelIdx + 2] = 12;
          sData[pixelIdx + 3] = 255;

          const bumpVal = Math.floor(Math.min(255, landElevation * 420));
          bData[pixelIdx] = bumpVal;
          bData[pixelIdx + 1] = bumpVal;
          bData[pixelIdx + 2] = bumpVal;
          bData[pixelIdx + 3] = 255;

          // ----------------------------------------------------
          // CRISP PINPRICK NIGHT CITY LIGHTS & URBAN THREADS
          // ----------------------------------------------------
          let cityScore = 0;
          for (const city of this._cityClusters) {
            const dLat = Math.abs(lat - city.lat);
            let dLong = Math.abs(long - city.long);
            if (dLong > 180) dLong = 360 - dLong;
            const dist = Math.sqrt(dLat * dLat + dLong * dLong);
            if (dist < city.radius) {
              const f = 1.0 - (dist / city.radius);
              cityScore += f * f * city.density;
            }
          }

          // High frequency noise for crisp starburst pinpricks & transport web lines
          const fineDotNoise = Math.pow(Math.max(0, noise.noise3D(nx * 120.0, ny * 120.0, nz * 120.0)), 2.8);
          const webNoise = Math.pow(Math.max(0, noise.noise3D(nx * 40.0, ny * 40.0, nz * 40.0)), 3.2);

          let lightIntensity = (cityScore * 0.8 + webNoise * 0.35) * (0.35 + fineDotNoise * 1.8);

          if (absLat > 62 || landElevation > 0.42) {
            lightIntensity = 0;
          }

          lightIntensity = Math.min(1.0, lightIntensity);

          if (lightIntensity > 0.06) {
            const core = Math.pow(lightIntensity, 2.2);
            nData[pixelIdx] = Math.floor(255 * (0.6 + 0.4 * core));
            nData[pixelIdx + 1] = Math.floor(180 * lightIntensity + 65 * core);
            nData[pixelIdx + 2] = Math.floor(40 * lightIntensity + 160 * core);
            nData[pixelIdx + 3] = 255;
          } else {
            nData[pixelIdx] = 0;
            nData[pixelIdx + 1] = 0;
            nData[pixelIdx + 2] = 0;
            nData[pixelIdx + 3] = 255;
          }
        }

        // ----------------------------------------------------
        // B. CLOUDS MAP GENERATION
        // ----------------------------------------------------
        const cNoise = noise.fbm(nx * 3.2, ny * 3.2, nz * 3.2, 5, 0.55);
        const cDetail = noise.fbm(nx * 11.0, ny * 11.0, nz * 11.0, 3, 0.5) * 0.25;
        const cloudDensity = cNoise + cDetail;

        if (cloudDensity > 0.16) {
          const alpha = Math.min(180, Math.floor((cloudDensity - 0.16) * 380));
          cData[pixelIdx] = 255;
          cData[pixelIdx + 1] = 255;
          cData[pixelIdx + 2] = 255;
          cData[pixelIdx + 3] = alpha;
        } else {
          cData[pixelIdx] = 0;
          cData[pixelIdx + 1] = 0;
          cData[pixelIdx + 2] = 0;
          cData[pixelIdx + 3] = 0;
        }
      }
    }

    dayCtx.putImageData(dayImg, 0, 0);
    nightCtx.putImageData(nightImg, 0, 0);
    specCtx.putImageData(specImg, 0, 0);
    bumpCtx.putImageData(bumpImg, 0, 0);
    cloudCtx.putImageData(cloudImg, 0, 0);

    const dayMap = new THREE.CanvasTexture(dayCanvas);
    dayMap.wrapS = THREE.RepeatWrapping;
    dayMap.wrapT = THREE.ClampToEdgeWrapping;
    dayMap.needsUpdate = true;

    const nightMap = new THREE.CanvasTexture(nightCanvas);
    nightMap.wrapS = THREE.RepeatWrapping;
    nightMap.wrapT = THREE.ClampToEdgeWrapping;
    nightMap.needsUpdate = true;

    const specularMap = new THREE.CanvasTexture(specCanvas);
    specularMap.wrapS = THREE.RepeatWrapping;
    specularMap.wrapT = THREE.ClampToEdgeWrapping;
    specularMap.needsUpdate = true;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.ClampToEdgeWrapping;
    bumpMap.needsUpdate = true;

    const cloudsMap = new THREE.CanvasTexture(cloudCanvas);
    cloudsMap.wrapS = THREE.RepeatWrapping;
    cloudsMap.wrapT = THREE.ClampToEdgeWrapping;
    cloudsMap.needsUpdate = true;

    return { dayMap, nightMap, specularMap, bumpMap, cloudsMap };
  }
}
