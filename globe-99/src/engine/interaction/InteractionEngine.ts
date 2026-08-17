import * as THREE from 'three';

export enum GestureType {
  TAP = 'TAP',
  DOUBLE_TAP = 'DOUBLE_TAP',
  LONG_PRESS = 'LONG_PRESS',
  DRAG_START = 'DRAG_START',
  DRAG = 'DRAG',
  DRAG_END = 'DRAG_END',
  PINCH_START = 'PINCH_START',
  PINCH = 'PINCH',
  PINCH_END = 'PINCH_END',
  ROTATE_START = 'ROTATE_START',
  ROTATE = 'ROTATE',
  ROTATE_END = 'ROTATE_END',
  HOVER_ENTER = 'HOVER_ENTER',
  HOVER_LEAVE = 'HOVER_LEAVE'
}

export interface GestureEvent {
  type: GestureType;
  pointer: THREE.Vector2; // Normalized device coordinates [-1, 1]
  screenX: number;
  screenY: number;
  deltaX?: number;
  deltaY?: number;
  velocityX?: number;
  velocityY?: number;
  scale?: number;
  rotation?: number; // radians
  intersect?: THREE.Intersection | null;
  targetObject?: THREE.Object3D | null;
}

export type GestureCallback = (event: GestureEvent) => void;

export interface InteractionEngineOptions {
  domElement: HTMLElement;
  camera: THREE.Camera;
  scene?: THREE.Scene;
  enablePhysicsMomentum?: boolean;
  momentumDamping?: number;
  tapMaxDuration?: number;
  doubleTapInterval?: number;
  longPressMinDuration?: number;
}

export class InteractionEngine {
  private _domElement: HTMLElement;
  private _camera: THREE.Camera;
  private _scene?: THREE.Scene;

  // 3D Raycasting
  private _raycaster = new THREE.Raycaster();
  private _ndcPointer = new THREE.Vector2();
  private _hoveredObject: THREE.Object3D | null = null;

  // Active Pointers & Gesture Tracking
  private _activePointers = new Map<number, { id: number; x: number; y: number; time: number }>();
  private _lastTapTime = 0;
  private _lastTapPos = { x: 0, y: 0 };
  private _longPressTimer: number | null = null;
  private _isDragging = false;
  private _isPinching = false;

  // Gesture Anchors
  private _dragStartPos = { x: 0, y: 0 };
  private _initialPinchDistance = 0;
  private _lastRotateAngle = 0;

  // Physics & Momentum State
  private _velocity = { x: 0, y: 0 };
  private _lastPointerPos = { x: 0, y: 0 };
  private _lastPointerTime = Date.now();
  private _enablePhysicsMomentum = true;
  private _momentumDamping = 0.92;

  // Configuration Thresholds
  private _tapMaxDuration = 280; // ms
  private _doubleTapInterval = 300; // ms
  private _longPressMinDuration = 500; // ms
  private _dragThreshold = 8; // px

  // Listener Subscribers Map
  private _listeners = new Map<GestureType, Set<GestureCallback>>();

  constructor(options: InteractionEngineOptions) {
    this._domElement = options.domElement;
    this._camera = options.camera;
    this._scene = options.scene;

    if (options.enablePhysicsMomentum !== undefined) this._enablePhysicsMomentum = options.enablePhysicsMomentum;
    if (options.momentumDamping !== undefined) this._momentumDamping = options.momentumDamping;
    if (options.tapMaxDuration !== undefined) this._tapMaxDuration = options.tapMaxDuration;
    if (options.doubleTapInterval !== undefined) this._doubleTapInterval = options.doubleTapInterval;
    if (options.longPressMinDuration !== undefined) this._longPressMinDuration = options.longPressMinDuration;

    this._bindEvents();
  }

  // ---------------------------------------------------------
  // Event Binding
  // ---------------------------------------------------------
  private _bindEvents(): void {
    const el = this._domElement;
    el.addEventListener('pointerdown', this._onPointerDown);
    el.addEventListener('pointermove', this._onPointerMove);
    el.addEventListener('pointerup', this._onPointerUp);
    el.addEventListener('pointercancel', this._onPointerCancel);
    el.addEventListener('wheel', this._onWheel, { passive: false });
  }

  // ---------------------------------------------------------
  // Pointer Event Handlers
  // ---------------------------------------------------------
  private _onPointerDown = (e: PointerEvent): void => {
    this._activePointers.set(e.pointerId, {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: Date.now()
    });

    const numPointers = this._activePointers.size;

    this._updateNdc(e.clientX, e.clientY);
    this._lastPointerPos = { x: e.clientX, y: e.clientY };
    this._lastPointerTime = Date.now();
    this._velocity = { x: 0, y: 0 };

    if (numPointers === 1) {
      this._dragStartPos = { x: e.clientX, y: e.clientY };
      this._isDragging = false;

      // Start Long Press Timer
      this._clearLongPressTimer();
      this._longPressTimer = window.setTimeout(() => {
        if (this._activePointers.size === 1 && !this._isDragging) {
          const intersect = this.raycastFirst();
          this._emit(GestureType.LONG_PRESS, {
            type: GestureType.LONG_PRESS,
            pointer: this._ndcPointer.clone(),
            screenX: e.clientX,
            screenY: e.clientY,
            intersect,
            targetObject: intersect?.object || null
          });
        }
      }, this._longPressMinDuration);

    } else if (numPointers === 2) {
      // Setup Multi-Touch Pinch & Rotate
      this._clearLongPressTimer();
      this._isDragging = false;

      const pts = Array.from(this._activePointers.values());
      const p1 = pts[0];
      const p2 = pts[1];

      this._initialPinchDistance = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      this._lastRotateAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

      this._isPinching = true;

      const centerX = (p1.x + p2.x) / 2;
      const centerY = (p1.y + p2.y) / 2;
      this._updateNdc(centerX, centerY);

      this._emit(GestureType.PINCH_START, {
        type: GestureType.PINCH_START,
        pointer: this._ndcPointer.clone(),
        screenX: centerX,
        screenY: centerY,
        scale: 1.0
      });

      this._emit(GestureType.ROTATE_START, {
        type: GestureType.ROTATE_START,
        pointer: this._ndcPointer.clone(),
        screenX: centerX,
        screenY: centerY,
        rotation: 0
      });
    }
  };

  private _onPointerMove = (e: PointerEvent): void => {
    if (this._activePointers.has(e.pointerId)) {
      this._activePointers.set(e.pointerId, {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        time: Date.now()
      });
    }

    const numPointers = this._activePointers.size;

    if (numPointers === 0) {
      // Hover Detection
      this._updateNdc(e.clientX, e.clientY);
      const intersect = this.raycastFirst();
      const newHover = intersect?.object || null;

      if (newHover !== this._hoveredObject) {
        if (this._hoveredObject) {
          this._emit(GestureType.HOVER_LEAVE, {
            type: GestureType.HOVER_LEAVE,
            pointer: this._ndcPointer.clone(),
            screenX: e.clientX,
            screenY: e.clientY,
            targetObject: this._hoveredObject
          });
        }
        this._hoveredObject = newHover;
        if (newHover) {
          this._emit(GestureType.HOVER_ENTER, {
            type: GestureType.HOVER_ENTER,
            pointer: this._ndcPointer.clone(),
            screenX: e.clientX,
            screenY: e.clientY,
            intersect,
            targetObject: newHover
          });
        }
      }
      return;
    }

    // Velocity Physics Tracking
    const now = Date.now();
    const dt = Math.max(0.001, (now - this._lastPointerTime) / 1000);
    const dx = e.clientX - this._lastPointerPos.x;
    const dy = e.clientY - this._lastPointerPos.y;

    this._velocity.x = dx / dt;
    this._velocity.y = dy / dt;

    this._lastPointerPos = { x: e.clientX, y: e.clientY };
    this._lastPointerTime = now;

    if (numPointers === 1) {
      const distMoved = Math.hypot(e.clientX - this._dragStartPos.x, e.clientY - this._dragStartPos.y);
      if (distMoved > this._dragThreshold) {
        this._clearLongPressTimer();

        if (!this._isDragging) {
          this._isDragging = true;
          this._updateNdc(e.clientX, e.clientY);
          this._emit(GestureType.DRAG_START, {
            type: GestureType.DRAG_START,
            pointer: this._ndcPointer.clone(),
            screenX: e.clientX,
            screenY: e.clientY
          });
        }

        this._updateNdc(e.clientX, e.clientY);
        const intersect = this.raycastFirst();

        this._emit(GestureType.DRAG, {
          type: GestureType.DRAG,
          pointer: this._ndcPointer.clone(),
          screenX: e.clientX,
          screenY: e.clientY,
          deltaX: dx,
          deltaY: dy,
          velocityX: this._velocity.x,
          velocityY: this._velocity.y,
          intersect,
          targetObject: intersect?.object || null
        });
      }
    } else if (numPointers === 2 && this._isPinching) {
      const pts = Array.from(this._activePointers.values());
      const p1 = pts[0];
      const p2 = pts[1];

      const currentDistance = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const scale = currentDistance / (this._initialPinchDistance || 1.0);

      const currentAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      let deltaAngle = currentAngle - this._lastRotateAngle;
      if (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2;
      if (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2;

      this._lastRotateAngle = currentAngle;

      const centerX = (p1.x + p2.x) / 2;
      const centerY = (p1.y + p2.y) / 2;
      this._updateNdc(centerX, centerY);

      this._emit(GestureType.PINCH, {
        type: GestureType.PINCH,
        pointer: this._ndcPointer.clone(),
        screenX: centerX,
        screenY: centerY,
        scale,
        deltaX: currentDistance - this._initialPinchDistance
      });

      this._emit(GestureType.ROTATE, {
        type: GestureType.ROTATE,
        pointer: this._ndcPointer.clone(),
        screenX: centerX,
        screenY: centerY,
        rotation: deltaAngle
      });
    }
  };

  private _onPointerUp = (e: PointerEvent): void => {
    const ptr = this._activePointers.get(e.pointerId);
    this._activePointers.delete(e.pointerId);
    this._clearLongPressTimer();

    this._updateNdc(e.clientX, e.clientY);
    const intersect = this.raycastFirst();

    if (this._isDragging) {
      this._isDragging = false;
      this._emit(GestureType.DRAG_END, {
        type: GestureType.DRAG_END,
        pointer: this._ndcPointer.clone(),
        screenX: e.clientX,
        screenY: e.clientY,
        velocityX: this._velocity.x,
        velocityY: this._velocity.y,
        intersect,
        targetObject: intersect?.object || null
      });
    } else if (ptr && !this._isPinching) {
      const duration = Date.now() - ptr.time;
      if (duration < this._tapMaxDuration) {
        const now = Date.now();
        const distFromLastTap = Math.hypot(e.clientX - this._lastTapPos.x, e.clientY - this._lastTapPos.y);

        if (now - this._lastTapTime < this._doubleTapInterval && distFromLastTap < 24) {
          // Double Tap Gesture
          this._emit(GestureType.DOUBLE_TAP, {
            type: GestureType.DOUBLE_TAP,
            pointer: this._ndcPointer.clone(),
            screenX: e.clientX,
            screenY: e.clientY,
            intersect,
            targetObject: intersect?.object || null
          });
          this._lastTapTime = 0;
        } else {
          // Single Tap Gesture
          this._lastTapTime = now;
          this._lastTapPos = { x: e.clientX, y: e.clientY };

          this._emit(GestureType.TAP, {
            type: GestureType.TAP,
            pointer: this._ndcPointer.clone(),
            screenX: e.clientX,
            screenY: e.clientY,
            intersect,
            targetObject: intersect?.object || null
          });
        }
      }
    }

    if (this._isPinching && this._activePointers.size < 2) {
      this._isPinching = false;
      this._emit(GestureType.PINCH_END, {
        type: GestureType.PINCH_END,
        pointer: this._ndcPointer.clone(),
        screenX: e.clientX,
        screenY: e.clientY
      });
      this._emit(GestureType.ROTATE_END, {
        type: GestureType.ROTATE_END,
        pointer: this._ndcPointer.clone(),
        screenX: e.clientX,
        screenY: e.clientY
      });
    }
  };

  private _onPointerCancel = (e: PointerEvent): void => {
    this._activePointers.delete(e.pointerId);
    this._clearLongPressTimer();
    this._isDragging = false;
    this._isPinching = false;
  };

  private _onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this._updateNdc(e.clientX, e.clientY);
    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;

    this._emit(GestureType.PINCH, {
      type: GestureType.PINCH,
      pointer: this._ndcPointer.clone(),
      screenX: e.clientX,
      screenY: e.clientY,
      scale: zoomFactor
    });
  };

  // ---------------------------------------------------------
  // Momentum Physics Update Loop
  // ---------------------------------------------------------
  public update(delta = 0.016): void {
    if (
      this._enablePhysicsMomentum &&
      !this._isDragging &&
      (Math.abs(this._velocity.x) > 0.5 || Math.abs(this._velocity.y) > 0.5)
    ) {
      const decay = Math.pow(this._momentumDamping, delta * 60);
      this._velocity.x *= decay;
      this._velocity.y *= decay;

      if (Math.abs(this._velocity.x) < 0.5) this._velocity.x = 0;
      if (Math.abs(this._velocity.y) < 0.5) this._velocity.y = 0;

      this._emit(GestureType.DRAG, {
        type: GestureType.DRAG,
        pointer: this._ndcPointer.clone(),
        screenX: this._lastPointerPos.x,
        screenY: this._lastPointerPos.y,
        deltaX: this._velocity.x * delta,
        deltaY: this._velocity.y * delta,
        velocityX: this._velocity.x,
        velocityY: this._velocity.y
      });
    }
  }

  // ---------------------------------------------------------
  // Raycasting Utilities
  // ---------------------------------------------------------
  public setCamera(camera: THREE.Camera): void {
    this._camera = camera;
  }

  public setScene(scene: THREE.Scene): void {
    this._scene = scene;
  }

  public raycastFirst(customObjects?: THREE.Object3D[]): THREE.Intersection | null {
    const hits = this.raycastAll(customObjects);
    return hits.length > 0 ? hits[0] : null;
  }

  public raycastAll(customObjects?: THREE.Object3D[]): THREE.Intersection[] {
    const targets = customObjects || (this._scene ? this._scene.children : []);
    if (!targets || targets.length === 0) return [];

    this._raycaster.setFromCamera(this._ndcPointer, this._camera);
    return this._raycaster.intersectObjects(targets, true);
  }

  private _updateNdc(screenX: number, screenY: number): void {
    const rect = this._domElement.getBoundingClientRect();
    this._ndcPointer.x = ((screenX - rect.left) / rect.width) * 2 - 1;
    this._ndcPointer.y = -((screenY - rect.top) / rect.height) * 2 + 1;
  }

  private _clearLongPressTimer(): void {
    if (this._longPressTimer !== null) {
      clearTimeout(this._longPressTimer);
      this._longPressTimer = null;
    }
  }

  // ---------------------------------------------------------
  // Reusable Event Subscription API
  // ---------------------------------------------------------
  public on(type: GestureType, cb: GestureCallback): () => void {
    if (!this._listeners.has(type)) {
      this._listeners.set(type, new Set());
    }
    this._listeners.get(type)!.add(cb);
    return () => this.off(type, cb);
  }

  public off(type: GestureType, cb: GestureCallback): void {
    const set = this._listeners.get(type);
    if (set) {
      set.delete(cb);
    }
  }

  private _emit(type: GestureType, event: GestureEvent): void {
    const set = this._listeners.get(type);
    if (set) {
      set.forEach((cb) => cb(event));
    }
  }

  public dispose(): void {
    const el = this._domElement;
    el.removeEventListener('pointerdown', this._onPointerDown);
    el.removeEventListener('pointermove', this._onPointerMove);
    el.removeEventListener('pointerup', this._onPointerUp);
    el.removeEventListener('pointercancel', this._onPointerCancel);
    el.removeEventListener('wheel', this._onWheel);
    this._clearLongPressTimer();
    this._listeners.clear();
  }
}
