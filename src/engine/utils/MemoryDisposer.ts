import * as THREE from 'three';

export class MemoryDisposer {
  /**
   * Recursively traverses a THREE.Object3D hierarchy and disposes of all geometries,
   * materials, and attached textures to prevent GPU memory leaks.
   */
  public static disposeObject(obj: THREE.Object3D): void {
    if (!obj) return;

    obj.traverse((child) => {
      // 1. Dispose Geometry
      if ('geometry' in child && (child as THREE.Mesh).geometry) {
        (child as THREE.Mesh).geometry.dispose();
      }

      // 2. Dispose Material(s)
      if ('material' in child && (child as THREE.Mesh).material) {
        const material = (child as THREE.Mesh).material;
        if (Array.isArray(material)) {
          material.forEach((mat) => MemoryDisposer.disposeMaterial(mat));
        } else {
          MemoryDisposer.disposeMaterial(material);
        }
      }
    });

    // 3. Detach from parent node
    if (obj.parent) {
      obj.parent.remove(obj);
    }
  }

  /**
   * Disposes of a single material and all associated texture properties.
   */
  public static disposeMaterial(material: THREE.Material): void {
    if (!material) return;

    // Iterate over all material properties to find and dispose textures
    Object.keys(material).forEach((key) => {
      const prop = (material as unknown as Record<string, unknown>)[key];
      if (prop && typeof prop === 'object' && 'isTexture' in prop) {
        (prop as THREE.Texture).dispose();
      }
    });

    material.dispose();
  }

  /**
   * Disposes of a THREE.WebGLRenderTarget and its textures.
   */
  public static disposeRenderTarget(renderTarget: THREE.WebGLRenderTarget): void {
    if (!renderTarget) return;
    if (renderTarget.texture) {
      renderTarget.texture.dispose();
    }
    renderTarget.dispose();
  }
}
