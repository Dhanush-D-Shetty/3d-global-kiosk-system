import { IEngineManager } from '../interfaces/IEngineManager';
import { EngineEvent } from '../interfaces/IEventPayloads';

type EventCallback<T = unknown> = (payload: T) => void;

export class EventManager implements IEngineManager {
  public readonly id = 'EventManager';
  private _listeners = new Map<EngineEvent, Set<EventCallback>>();

  public on<T = unknown>(event: EngineEvent, callback: EventCallback<T>): () => void {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    const set = this._listeners.get(event)!;
    set.add(callback as EventCallback);

    return () => this.off(event, callback);
  }

  public off<T = unknown>(event: EngineEvent, callback: EventCallback<T>): void {
    const set = this._listeners.get(event);
    if (set) {
      set.delete(callback as EventCallback);
    }
  }

  public emit<T = unknown>(event: EngineEvent, payload?: T): void {
    const set = this._listeners.get(event);
    if (set) {
      set.forEach((cb) => cb(payload));
    }
  }

  public dispose(): void {
    this._listeners.clear();
  }
}
