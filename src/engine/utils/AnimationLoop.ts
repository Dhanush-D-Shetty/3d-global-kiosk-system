import * as THREE from 'three';

export type FrameCallback = (delta: number, elapsedTime: number) => void;

export class AnimationLoop {
  private _clock = new THREE.Clock();
  private _animFrameId: number | null = null;
  private _isRunning = false;
  private _callbacks = new Set<FrameCallback>();
  private _targetFps = 60;
  private _frameInterval = 1000 / 60;
  private _lastFrameTime = 0;

  constructor(targetFps = 60) {
    this.setTargetFps(targetFps);
  }

  public get targetFps(): number {
    return this._targetFps;
  }

  public setTargetFps(fps: number): void {
    this._targetFps = fps;
    this._frameInterval = 1000 / Math.max(1, fps);
  }

  public addCallback(cb: FrameCallback): () => void {
    this._callbacks.add(cb);
    return () => this.removeCallback(cb);
  }

  public removeCallback(cb: FrameCallback): void {
    this._callbacks.delete(cb);
  }

  public start(): void {
    if (this._isRunning) return;
    this._isRunning = true;
    this._clock.start();
    this._lastFrameTime = performance.now();
    this._tick();
  }

  private _tick = (): void => {
    if (!this._isRunning) return;

    const now = performance.now();
    const elapsedSinceLast = now - this._lastFrameTime;

    if (elapsedSinceLast >= this._frameInterval) {
      this._lastFrameTime = now - (elapsedSinceLast % this._frameInterval);

      const delta = this._clock.getDelta();
      const elapsedTime = this._clock.getElapsedTime();

      this._callbacks.forEach((cb) => cb(delta, elapsedTime));
    }

    this._animFrameId = requestAnimationFrame(this._tick);
  };

  public stop(): void {
    this._isRunning = false;
    if (this._animFrameId !== null) {
      cancelAnimationFrame(this._animFrameId);
      this._animFrameId = null;
    }
  }

  public dispose(): void {
    this.stop();
    this._callbacks.clear();
  }
}
