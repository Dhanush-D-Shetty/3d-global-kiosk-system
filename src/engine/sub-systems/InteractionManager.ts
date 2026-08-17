import { IEngineManager } from '../interfaces/IEngineManager';
import { CameraManager } from '../core/CameraManager';
import { SceneManager } from '../core/SceneManager';
import { EventManager } from '../core/EventManager';
import { EngineEvent } from '../interfaces/IEventPayloads';
import { InteractionEngine, GestureType, GestureEvent } from '../interaction/InteractionEngine';

export { GestureType };
export type { GestureEvent };

export class InteractionManager implements IEngineManager {
  public readonly id = 'InteractionManager';
  private _cameraManager: CameraManager;
  private _sceneManager: SceneManager;
  private _eventManager: EventManager;

  public readonly engine: InteractionEngine;

  constructor(
    domElement: HTMLElement,
    cameraManager: CameraManager,
    sceneManager: SceneManager,
    eventManager: EventManager
  ) {
    this._cameraManager = cameraManager;
    this._sceneManager = sceneManager;
    this._eventManager = eventManager;

    this.engine = new InteractionEngine({
      domElement,
      camera: this._cameraManager.camera,
      scene: this._sceneManager.scene,
      enablePhysicsMomentum: true
    });

    this._bindGestureEvents();
  }

  private _bindGestureEvents(): void {
    // 1. Tap & 3D Object Selection Broadcast
    this.engine.on(GestureType.TAP, (e: GestureEvent) => {
      if (e.targetObject) {
        this._eventManager.emit(EngineEvent.INTERACTION_NODE_SELECT, {
          objectName: e.targetObject.name,
          point: e.intersect ? e.intersect.point.toArray() : [0, 0, 0]
        });
      }
    });

    // 2. Double Tap Target Fly-to / Zoom Broadcast
    this.engine.on(GestureType.DOUBLE_TAP, (e: GestureEvent) => {
      if (e.intersect) {
        this._cameraManager.zoomTo(e.intersect.point, 50, 1.8);
      }
    });

    // 3. Long Press Event Broadcast
    this.engine.on(GestureType.LONG_PRESS, (e: GestureEvent) => {
      if (e.targetObject) {
        this._eventManager.emit(EngineEvent.INTERACTION_TOUCH_START, {
          objectName: e.targetObject.name,
          gesture: 'LONG_PRESS'
        });
      }
    });
  }

  public update(delta: number): void {
    this.engine.setCamera(this._cameraManager.camera);
    this.engine.setScene(this._sceneManager.scene);
    this.engine.update(delta);
  }

  public dispose(): void {
    this.engine.dispose();
  }
}
