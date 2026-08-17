export type AIActionType = 
  | 'FOCUS_EARTH'
  | 'FOCUS_AIRPORT'
  | 'FOCUS_FLIGHT'
  | 'TRIGGER_WAYFINDING'
  | 'CHANGE_WEATHER_MOOD';

export interface IAICommand {
  action: AIActionType;
  parameters: Record<string, unknown>;
  confidence: number;
}

export interface IAISpatialSnapshot {
  timestamp: number;
  viewMode: string;
  camera: {
    position: { x: number; y: number; z: number };
    target: { x: number; y: number; z: number };
  };
  selectedFlightId?: string;
  selectedGateId?: string;
  visibleAirportTerminals: string[];
}
