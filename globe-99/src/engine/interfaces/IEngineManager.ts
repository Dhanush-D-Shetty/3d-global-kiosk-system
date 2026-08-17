export interface ILifecycle {
  init(): Promise<void>;
  reset(): void;
}

export interface IUpdatable {
  update(delta: number, time: number): void;
}

export interface IDisposable {
  dispose(): void;
}

export interface IEngineManager extends Partial<ILifecycle>, Partial<IUpdatable>, Partial<IDisposable> {
  readonly id: string;
}
