import { IEngineManager } from '../interfaces/IEngineManager';
import { LightingManager } from '../core/LightingManager';

export class WeatherManager implements IEngineManager {
  public readonly id = 'WeatherManager';
  private _lightingManager: LightingManager;

  constructor(lightingManager: LightingManager) {
    this._lightingManager = lightingManager;
  }

  public setWeatherCondition(condition: 'CLEAR' | 'RAIN' | 'NIGHT'): void {
    switch (condition) {
      case 'CLEAR':
        this._lightingManager.setMood(0.6, 1.5, 0xffffff);
        break;
      case 'RAIN':
        this._lightingManager.setMood(0.3, 0.5, 0x64748b);
        break;
      case 'NIGHT':
        this._lightingManager.setMood(0.1, 0.2, 0x1e3a8a);
        break;
    }
  }

  public dispose(): void {
    // Weather cleanup
  }
}
