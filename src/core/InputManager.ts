/**
 * 입력 관리 시스템
 * 키보드, 마우스, 터치 입력을 통합 관리
 * GameMaker의 input system을 참고하여 설계
 */
export class InputManager {
  private keys: Map<string, boolean> = new Map();
  private previousKeys: Map<string, boolean> = new Map();
  private mousePosition: { x: number; y: number } = { x: 0, y: 0 };
  private mouseButtons: Map<number, boolean> = new Map();
  private previousMouseButtons: Map<number, boolean> = new Map();

  // 터치 지원
  private touches: Map<number, Touch> = new Map();
  private previousTouches: Map<number, Touch> = new Map();

  // 입력 이벤트 콜백
  private keyCallbacks: Map<string, Function[]> = new Map();
  private mouseCallbacks: Map<string, Function[]> = new Map();
  private touchCallbacks: Map<string, Function[]> = new Map();

  constructor() {
    this.initializeEventListeners();
  }

  /**
   * 이벤트 리스너 초기화
   */
  private initializeEventListeners(): void {
    // 키보드 이벤트
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      this.keys.set(e.code, true);
      this.triggerKeyCallbacks('keydown', e);
    });

    window.addEventListener('keyup', (e: KeyboardEvent) => {
      this.keys.set(e.code, false);
      this.triggerKeyCallbacks('keyup', e);
    });

    // 마우스 이벤트
    window.addEventListener('mousemove', (e: MouseEvent) => {
      this.mousePosition.x = e.clientX;
      this.mousePosition.y = e.clientY;
      this.triggerMouseCallbacks('mousemove', e);
    });

    window.addEventListener('mousedown', (e: MouseEvent) => {
      this.mouseButtons.set(e.button, true);
      this.triggerMouseCallbacks('mousedown', e);
    });

    window.addEventListener('mouseup', (e: MouseEvent) => {
      this.mouseButtons.set(e.button, false);
      this.triggerMouseCallbacks('mouseup', e);
    });

    // 터치 이벤트
    window.addEventListener('touchstart', (e: TouchEvent) => {
      e.preventDefault();
      for (const touch of e.changedTouches) {
        this.touches.set(touch.identifier, touch);
      }
      this.triggerTouchCallbacks('touchstart', e);
    });

    window.addEventListener('touchmove', (e: TouchEvent) => {
      e.preventDefault();
      for (const touch of e.changedTouches) {
        this.touches.set(touch.identifier, touch);
      }
      this.triggerTouchCallbacks('touchmove', e);
    });

    window.addEventListener('touchend', (e: TouchEvent) => {
      e.preventDefault();
      for (const touch of e.changedTouches) {
        this.touches.delete(touch.identifier);
      }
      this.triggerTouchCallbacks('touchend', e);
    });
  }

  /**
   * 매 프레임 업데이트
   */
  public update(): void {
    // 이전 프레임 상태 저장
    this.previousKeys.clear();
    this.keys.forEach((value, key) => {
      this.previousKeys.set(key, value);
    });

    this.previousMouseButtons.clear();
    this.mouseButtons.forEach((value, button) => {
      this.previousMouseButtons.set(button, value);
    });

    this.previousTouches.clear();
    this.touches.forEach((touch, id) => {
      this.previousTouches.set(id, touch);
    });
  }

  // 키보드 입력 메서드들
  public isKeyPressed(keyCode: string): boolean {
    return this.keys.get(keyCode) || false;
  }

  public isKeyJustPressed(keyCode: string): boolean {
    return (
      (this.keys.get(keyCode) || false) &&
      !(this.previousKeys.get(keyCode) || false)
    );
  }

  public isKeyJustReleased(keyCode: string): boolean {
    return (
      !(this.keys.get(keyCode) || false) &&
      (this.previousKeys.get(keyCode) || false)
    );
  }

  // 마우스 입력 메서드들
  public isMouseButtonPressed(button: number): boolean {
    return this.mouseButtons.get(button) || false;
  }

  public isMouseButtonJustPressed(button: number): boolean {
    return (
      (this.mouseButtons.get(button) || false) &&
      !(this.previousMouseButtons.get(button) || false)
    );
  }

  public isMouseButtonJustReleased(button: number): boolean {
    return (
      !(this.mouseButtons.get(button) || false) &&
      (this.previousMouseButtons.get(button) || false)
    );
  }

  public getMousePosition(): { x: number; y: number } {
    return { ...this.mousePosition };
  }

  public getMouseDelta(): { x: number; y: number } {
    // 이전 프레임과의 차이 계산 (구현 필요)
    return { x: 0, y: 0 };
  }

  // 터치 입력 메서드들
  public getTouchCount(): number {
    return this.touches.size;
  }

  public getTouch(touchId: number): Touch | null {
    return this.touches.get(touchId) || null;
  }

  public getAllTouches(): Touch[] {
    return Array.from(this.touches.values());
  }

  // 콜백 시스템
  public addKeyCallback(event: string, callback: Function): void {
    if (!this.keyCallbacks.has(event)) {
      this.keyCallbacks.set(event, []);
    }
    this.keyCallbacks.get(event)!.push(callback);
  }

  public addMouseCallback(event: string, callback: Function): void {
    if (!this.mouseCallbacks.has(event)) {
      this.mouseCallbacks.set(event, []);
    }
    this.mouseCallbacks.get(event)!.push(callback);
  }

  public addTouchCallback(event: string, callback: Function): void {
    if (!this.touchCallbacks.has(event)) {
      this.touchCallbacks.set(event, []);
    }
    this.touchCallbacks.get(event)!.push(callback);
  }

  private triggerKeyCallbacks(event: string, e: KeyboardEvent): void {
    const callbacks = this.keyCallbacks.get(event);
    if (callbacks) {
      callbacks.forEach(callback => callback(e));
    }
  }

  private triggerMouseCallbacks(event: string, e: MouseEvent): void {
    const callbacks = this.mouseCallbacks.get(event);
    if (callbacks) {
      callbacks.forEach(callback => callback(e));
    }
  }

  private triggerTouchCallbacks(event: string, e: TouchEvent): void {
    const callbacks = this.touchCallbacks.get(event);
    if (callbacks) {
      callbacks.forEach(callback => callback(e));
    }
  }

  // 입력 상태 초기화
  public reset(): void {
    this.keys.clear();
    this.previousKeys.clear();
    this.mouseButtons.clear();
    this.previousMouseButtons.clear();
    this.touches.clear();
    this.previousTouches.clear();
  }

  // 디버그 정보
  public getDebugInfo(): any {
    return {
      pressedKeys: Array.from(this.keys.entries())
        .filter(([_, pressed]) => pressed)
        .map(([key]) => key),
      mousePosition: this.mousePosition,
      pressedMouseButtons: Array.from(this.mouseButtons.entries())
        .filter(([_, pressed]) => pressed)
        .map(([button]) => button),
      touchCount: this.touches.size,
      activeTouches: Array.from(this.touches.keys()),
    };
  }
}
