export enum EngineEvent {
  // Engine Lifecycle Events
  ENGINE_READY = 'engine:ready',
  ENGINE_RESIZE = 'engine:resize',
  ENGINE_TICK = 'engine:tick',

  // Asset Events
  ASSETS_PROGRESS = 'assets:progress',
  ASSETS_LOADED = 'assets:loaded',

  // Spatial Interaction Events
  INTERACTION_TOUCH_START = 'interaction:touch_start',
  INTERACTION_TOUCH_END = 'interaction:touch_end',
  INTERACTION_NODE_SELECT = 'interaction:node_select',

  // Domain Events
  FLIGHT_SELECTED = 'flight:selected',
  AIRPORT_GATE_HIGHLIGHTED = 'airport:gate_highlighted',
  WEATHER_UPDATED = 'weather:updated',
  CAMERA_VIEW_CHANGED = 'camera:view_changed',

  // AI Events
  AI_INTENT_RECEIVED = 'ai:intent_received',
  AI_STATE_SERIALIZED = 'ai:state_serialized'
}

export interface IResizePayload {
  width: number;
  height: number;
  pixelRatio: number;
}

export interface IFlightSelectPayload {
  flightId: string;
  originLat: number;
  originLong: number;
  destLat: number;
  destLong: number;
}

export interface IAISpatialStatePayload {
  activeMode: 'EARTH' | 'AIRPORT' | 'FLIGHT_DETAIL';
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  focusedEntityId?: string;
}
