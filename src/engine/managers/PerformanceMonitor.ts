import Stats from 'three/examples/jsm/libs/stats.module.js';

export class PerformanceMonitor {
  private _stats: Stats | null = null;
  private _container: HTMLElement;
  private _fpsHistory: number[] = [];
  private _maxHistorySize = 60;
  private _averageFps = 60;

  constructor(container: HTMLElement, showStats = true) {
    this._container = container;
    if (showStats) {
      this._initStats();
    }
  }

  private _initStats(): void {
    this._stats = new Stats();
    this._stats.dom.style.position = 'absolute';
    this._stats.dom.style.top = '10px';
    this._stats.dom.style.left = '10px';
    this._stats.dom.style.zIndex = '100';
    this._container.appendChild(this._stats.dom);
  }

  public begin(): void {
    if (this._stats) {
      this._stats.begin();
    }
  }

  public end(delta: number): void {
    if (this._stats) {
      this._stats.end();
    }

    // Record rolling average FPS
    const currentFps = delta > 0 ? 1 / delta : 60;
    this._fpsHistory.push(currentFps);
    if (this._fpsHistory.length > this._maxHistorySize) {
      this._fpsHistory.shift();
    }

    const sum = this._fpsHistory.reduce((acc, val) => acc + val, 0);
    this._averageFps = Math.round(sum / this._fpsHistory.length);
  }

  public get averageFps(): number {
    return this._averageFps;
  }

  public show(): void {
    if (this._stats && this._stats.dom) {
      this._stats.dom.style.display = 'block';
    }
  }

  public hide(): void {
    if (this._stats && this._stats.dom) {
      this._stats.dom.style.display = 'none';
    }
  }

  public dispose(): void {
    if (this._stats && this._stats.dom && this._stats.dom.parentElement) {
      this._stats.dom.parentElement.removeChild(this._stats.dom);
      this._stats = null;
    }
  }
}
