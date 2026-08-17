import { IEngineManager } from '../interfaces/IEngineManager';
import { EventManager } from '../core/EventManager';
import { CameraManager } from '../core/CameraManager';
import { EngineEvent } from '../interfaces/IEventPayloads';
import { IAICommand, IAISpatialSnapshot } from '../interfaces/IAICommands';

export class AIManager implements IEngineManager {
  public readonly id = 'AIManager';
  private _eventManager: EventManager;
  private _cameraManager: CameraManager;

  constructor(eventManager: EventManager, cameraManager: CameraManager) {
    this._eventManager = eventManager;
    this._cameraManager = cameraManager;

    this._eventManager.on(EngineEvent.AI_INTENT_RECEIVED, (payload) => {
      this.executeAICommand(payload as IAICommand);
    });
  }

  public serializeSpatialState(): IAISpatialSnapshot {
    return {
      timestamp: Date.now(),
      viewMode: 'EARTH',
      camera: {
        position: {
          x: this._cameraManager.camera.position.x,
          y: this._cameraManager.camera.position.y,
          z: this._cameraManager.camera.position.z
        },
        target: {
          x: this._cameraManager.target.x,
          y: this._cameraManager.target.y,
          z: this._cameraManager.target.z
        }
      },
      visibleAirportTerminals: ['T1', 'T2', 'T3']
    };
  }

  public executeAICommand(command: IAICommand): void {
    switch (command.action) {
      case 'FOCUS_EARTH':
        // Camera return to earth view
        break;
      case 'FOCUS_AIRPORT':
        // Zoom camera to airport twin
        break;
      default:
        console.warn(`Unrecognized AI command: ${command.action}`);
    }
  }

  public dispose(): void {
    // Teardown AI subscriptions
  }
}
