import { CameraManager } from './CameraManager';
import { RendererManager } from './RendererManager';

export type ResizeCallback = (width: number, height: number) => void;

export class ResizeManager {
  private _container: HTMLElement;
  private _cameraManager: CameraManager;
  private _rendererManager: RendererManager;
  private _resizeObserver: ResizeObserver | null = null;
  private _callbacks = new Set<ResizeCallback>();

  constructor(container: HTMLElement, cameraManager: CameraManager, rendererManager: RendererManager) {
    this._container = container;
    this._cameraManager = cameraManager;
    this._rendererManager = rendererManager;

    this._initObserver();
  }

  private _initObserver(): void {
    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const width = entry.contentRect.width || this._container.clientWidth;
          const height = entry.contentRect.height || this._container.clientHeight;
          this.handleResize(width, height);
        }
      });
      this._resizeObserver.observe(this._container);
    } else {
      window.addEventListener('resize', this._onWindowResize);
    }
  }

  private _onWindowResize = (): void => {
    const width = this._container.clientWidth || window.innerWidth;
    const height = this._container.clientHeight || window.innerHeight;
    this.handleResize(width, height);
  };

  public handleResize(width: number, height: number): void {
    if (width === 0 || height === 0) return;
    this._cameraManager.updateAspect(width, height);
    this._rendererManager.resize(width, height);
    this._callbacks.forEach((cb) => cb(width, height));
  }

  public onResize(cb: ResizeCallback): () => void {
    this._callbacks.add(cb);
    return () => this._callbacks.delete(cb);
  }

  public dispose(): void {
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    } else {
      window.removeEventListener('resize', this._onWindowResize);
    }
    this._callbacks.clear();
  }
}
