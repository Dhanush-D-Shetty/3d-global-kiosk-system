import { IEngineManager } from '../interfaces/IEngineManager';
import { CameraEngine, CameraMode, CameraTransitionOptions, FollowOptions } from '../camera/CameraEngine';

export { CameraMode };
export type { CameraTransitionOptions, FollowOptions };

export class CameraManager extends CameraEngine implements IEngineManager {
  public readonly id = 'CameraManager';

  constructor(width: number, height: number) {
    super(undefined, width, height);
  }
}
