import { EngineConfig } from '../types/engine.types';
import { CameraEngine, CameraMode, CameraTransitionOptions, FollowOptions } from '../camera/CameraEngine';

export { CameraMode };
export type { CameraTransitionOptions, FollowOptions };

export class CameraManager extends CameraEngine {
  constructor(domElement: HTMLElement, width: number, height: number, config: EngineConfig['controls']) {
    super(domElement, width, height);

    if (config.enableOrbitControls && this.controls) {
      this.initOrbitControls(config);
    }
  }

  public initOrbitControls(config: EngineConfig['controls']): void {
    if (!this.controls) return;
    this.controls.enableDamping = config.enableDamping;
    this.controls.dampingFactor = config.dampingFactor;

    if (config.maxPolarAngle !== undefined) this.controls.maxPolarAngle = config.maxPolarAngle;
    if (config.minDistance !== undefined) this.controls.minDistance = config.minDistance;
    if (config.maxDistance !== undefined) this.controls.maxDistance = config.maxDistance;

    this.controls.target.copy(this.target);
    this.controls.update();
  }
}
