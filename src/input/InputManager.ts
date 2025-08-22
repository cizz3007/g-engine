import { EventManager, EventType, IEvent } from '../core/EventManager';
import { Vector2 } from '../math/Vector2';

import {
  KeyCode,
  MouseButton,
  InputState,
  GamepadButton,
  GamepadAxis,
  KeyboardEventData,
  MouseEventData,
  TouchEventData,
  GamepadState,
  InputBinding,
  InputAction,
  InputContext,
  TouchPoint,
} from './InputTypes';

// 브라우저 전역 객체 타입 정의
declare const globalThis: any;

// 타입들을 다시 export
export {
  KeyCode,
  MouseButton,
  InputState,
  GamepadButton,
  GamepadAxis,
  KeyboardEventData,
  MouseEventData,
  TouchEventData,
  GamepadState,
  InputBinding,
  InputAction,
  InputContext,
  TouchPoint,
};

/**
 * 키보드 상태 관리
 */
class KeyboardState {
  private keyStates: Map<KeyCode, InputState> = new Map();
  private previousKeyStates: Map<KeyCode, InputState> = new Map();

  updateKey(keyCode: KeyCode, pressed: boolean): void {
    const currentState = this.keyStates.get(keyCode) || InputState.UP;
    const wasPressed =
      currentState === InputState.DOWN || currentState === InputState.PRESSED;

    if (pressed && !wasPressed) {
      this.keyStates.set(keyCode, InputState.PRESSED);
    } else if (pressed && wasPressed) {
      this.keyStates.set(keyCode, InputState.DOWN);
    } else if (!pressed && wasPressed) {
      this.keyStates.set(keyCode, InputState.RELEASED);
    } else {
      this.keyStates.set(keyCode, InputState.UP);
    }
  }

  getKeyState(keyCode: KeyCode): InputState {
    return this.keyStates.get(keyCode) || InputState.UP;
  }

  isKeyPressed(keyCode: KeyCode): boolean {
    return this.getKeyState(keyCode) === InputState.PRESSED;
  }

  isKeyDown(keyCode: KeyCode): boolean {
    const state = this.getKeyState(keyCode);
    return state === InputState.DOWN || state === InputState.PRESSED;
  }

  isKeyReleased(keyCode: KeyCode): boolean {
    return this.getKeyState(keyCode) === InputState.RELEASED;
  }

  update(): void {
    // 이전 프레임 상태 저장
    this.previousKeyStates.clear();
    for (const [key, state] of this.keyStates) {
      this.previousKeyStates.set(key, state);
    }

    // PRESSED -> DOWN, RELEASED -> UP 전환
    for (const [key, state] of this.keyStates) {
      if (state === InputState.PRESSED) {
        this.keyStates.set(key, InputState.DOWN);
      } else if (state === InputState.RELEASED) {
        this.keyStates.set(key, InputState.UP);
      }
    }
  }
}

/**
 * 마우스 상태 관리
 */
class MouseState {
  private buttonStates: Map<MouseButton, InputState> = new Map();
  public position: Vector2 = new Vector2();
  public delta: Vector2 = new Vector2();
  public wheelDelta: Vector2 = new Vector2();
  private previousPosition: Vector2 = new Vector2();

  updateButton(button: MouseButton, pressed: boolean): void {
    const currentState = this.buttonStates.get(button) || InputState.UP;
    const wasPressed =
      currentState === InputState.DOWN || currentState === InputState.PRESSED;

    if (pressed && !wasPressed) {
      this.buttonStates.set(button, InputState.PRESSED);
    } else if (pressed && wasPressed) {
      this.buttonStates.set(button, InputState.DOWN);
    } else if (!pressed && wasPressed) {
      this.buttonStates.set(button, InputState.RELEASED);
    } else {
      this.buttonStates.set(button, InputState.UP);
    }
  }

  updatePosition(x: number, y: number): void {
    this.previousPosition.copy(this.position);
    this.position.set(x, y);
    this.delta = Vector2.subtract(this.position, this.previousPosition);
  }

  updateWheel(deltaX: number, deltaY: number): void {
    this.wheelDelta.set(deltaX, deltaY);
  }

  getButtonState(button: MouseButton): InputState {
    return this.buttonStates.get(button) || InputState.UP;
  }

  isButtonPressed(button: MouseButton): boolean {
    return this.getButtonState(button) === InputState.PRESSED;
  }

  isButtonDown(button: MouseButton): boolean {
    const state = this.getButtonState(button);
    return state === InputState.DOWN || state === InputState.PRESSED;
  }

  isButtonReleased(button: MouseButton): boolean {
    return this.getButtonState(button) === InputState.RELEASED;
  }

  update(): void {
    // PRESSED -> DOWN, RELEASED -> UP 전환
    for (const [button, state] of this.buttonStates) {
      if (state === InputState.PRESSED) {
        this.buttonStates.set(button, InputState.DOWN);
      } else if (state === InputState.RELEASED) {
        this.buttonStates.set(button, InputState.UP);
      }
    }

    // 휠 델타 리셋
    this.wheelDelta.set(0, 0);
  }
}

/**
 * 터치 상태 관리
 */
class TouchState {
  private activeTouches: Map<number, TouchPoint> = new Map();

  updateTouch(touch: TouchPoint): void {
    this.activeTouches.set(touch.id, touch);
  }

  removeTouch(touchId: number): void {
    this.activeTouches.delete(touchId);
  }

  getTouch(touchId: number): TouchPoint | undefined {
    return this.activeTouches.get(touchId);
  }

  getAllTouches(): TouchPoint[] {
    return Array.from(this.activeTouches.values());
  }

  getTouchCount(): number {
    return this.activeTouches.size;
  }

  clear(): void {
    this.activeTouches.clear();
  }
}

/**
 * 입력 관리자 - 모든 입력을 통합 관리하는 시스템
 */
export class InputManager {
  private static instance: InputManager;

  private eventManager: EventManager;
  private keyboardState: KeyboardState;
  private mouseState: MouseState;
  private touchState: TouchState;
  private gamepadStates: Map<number, GamepadState> = new Map();

  // 입력 바인딩 시스템
  private inputContexts: Map<string, InputContext> = new Map();
  private activeContext: string = 'default';
  private inputActions: Map<string, InputAction> = new Map();

  // 이벤트 리스너 저장
  private eventListeners: Map<string, (event: Event) => void> = new Map();

  // 성능 통계
  private stats = {
    keyboardEvents: 0,
    mouseEvents: 0,
    touchEvents: 0,
    gamepadPolls: 0,
    lastUpdateTime: 0,
    totalUpdateTime: 0,
    updateCount: 0,
  };

  private constructor() {
    this.eventManager = EventManager.getInstance();
    this.keyboardState = new KeyboardState();
    this.mouseState = new MouseState();
    this.touchState = new TouchState();

    this.createDefaultContext();
    this.setupEventListeners();
  }

  static getInstance(): InputManager {
    if (!InputManager.instance) {
      InputManager.instance = new InputManager();
    }
    return InputManager.instance;
  }

  /**
   * 기본 입력 컨텍스트 생성
   */
  private createDefaultContext(): void {
    const defaultContext: InputContext = {
      name: 'default',
      bindings: new Map(),
      enabled: true,
      priority: 0,
    };

    this.inputContexts.set('default', defaultContext);
  }

  /**
   * DOM 이벤트 리스너 설정
   */
  private setupEventListeners(): void {
    // 키보드 이벤트
    const keyDownHandler = (event: any) =>
      this.handleKeyboardEvent(event, true);
    const keyUpHandler = (event: any) => this.handleKeyboardEvent(event, false);

    // 마우스 이벤트
    const mouseDownHandler = (event: any) =>
      this.handleMouseButtonEvent(event, true);
    const mouseUpHandler = (event: any) =>
      this.handleMouseButtonEvent(event, false);
    const mouseMoveHandler = (event: any) => this.handleMouseMoveEvent(event);
    const wheelHandler = (event: any) => this.handleWheelEvent(event);

    // 터치 이벤트
    const touchStartHandler = (event: any) =>
      this.handleTouchEvent(event, 'start');
    const touchMoveHandler = (event: any) =>
      this.handleTouchEvent(event, 'move');
    const touchEndHandler = (event: any) => this.handleTouchEvent(event, 'end');
    const touchCancelHandler = (event: any) =>
      this.handleTouchEvent(event, 'cancel');

    // 이벤트 리스너 저장 (나중에 제거하기 위해)
    this.eventListeners.set('keydown', keyDownHandler);
    this.eventListeners.set('keyup', keyUpHandler);
    this.eventListeners.set('mousedown', mouseDownHandler);
    this.eventListeners.set('mouseup', mouseUpHandler);
    this.eventListeners.set('mousemove', mouseMoveHandler);
    this.eventListeners.set('wheel', wheelHandler);
    this.eventListeners.set('touchstart', touchStartHandler);
    this.eventListeners.set('touchmove', touchMoveHandler);
    this.eventListeners.set('touchend', touchEndHandler);
    this.eventListeners.set('touchcancel', touchCancelHandler);

    // 브라우저 환경에서만 이벤트 리스너 등록
    if (typeof globalThis !== 'undefined' && globalThis.window) {
      const win = globalThis.window as any;
      win.addEventListener('keydown', keyDownHandler);
      win.addEventListener('keyup', keyUpHandler);
      win.addEventListener('mousedown', mouseDownHandler);
      win.addEventListener('mouseup', mouseUpHandler);
      win.addEventListener('mousemove', mouseMoveHandler);
      win.addEventListener('wheel', wheelHandler);
      win.addEventListener('touchstart', touchStartHandler, { passive: false });
      win.addEventListener('touchmove', touchMoveHandler, { passive: false });
      win.addEventListener('touchend', touchEndHandler);
      win.addEventListener('touchcancel', touchCancelHandler);
    }
  }

  /**
   * 키보드 이벤트 처리
   */
  private handleKeyboardEvent(event: any, pressed: boolean): void {
    this.stats.keyboardEvents++;

    const keyCode = event.code as KeyCode;
    this.keyboardState.updateKey(keyCode, pressed);

    const eventData: KeyboardEventData = {
      keyCode,
      state: pressed ? InputState.PRESSED : InputState.RELEASED,
      repeat: event.repeat,
      timestamp: performance.now(),
      modifiers: {
        shift: event.shiftKey,
        ctrl: event.ctrlKey,
        alt: event.altKey,
        meta: event.metaKey,
      },
    };

    const inputEvent: IEvent = {
      type: pressed ? EventType.KEY_PRESSED : EventType.KEY_RELEASED,
      target: this,
      data: eventData,
      timestamp: performance.now(),
    };

    this.eventManager.emitEvent(inputEvent);
    this.updateInputActions();
  }

  /**
   * 마우스 버튼 이벤트 처리
   */
  private handleMouseButtonEvent(event: any, pressed: boolean): void {
    this.stats.mouseEvents++;

    const button = event.button as MouseButton;
    this.mouseState.updateButton(button, pressed);
    this.mouseState.updatePosition(event.clientX, event.clientY);

    const eventData: MouseEventData = {
      button,
      position: this.mouseState.position.clone(),
      state: pressed ? InputState.PRESSED : InputState.RELEASED,
      timestamp: performance.now(),
      modifiers: {
        shift: event.shiftKey,
        ctrl: event.ctrlKey,
        alt: event.altKey,
        meta: event.metaKey,
      },
    };

    const inputEvent: IEvent = {
      type: pressed ? EventType.MOUSE_PRESSED : EventType.MOUSE_RELEASED,
      target: this,
      data: eventData,
      timestamp: performance.now(),
    };

    this.eventManager.emitEvent(inputEvent);
    this.updateInputActions();
  }

  /**
   * 마우스 이동 이벤트 처리
   */
  private handleMouseMoveEvent(event: any): void {
    this.mouseState.updatePosition(event.clientX, event.clientY);
  }

  /**
   * 휠 이벤트 처리
   */
  private handleWheelEvent(event: any): void {
    this.mouseState.updateWheel(event.deltaX, event.deltaY);
    event.preventDefault();
  }

  /**
   * 터치 이벤트 처리
   */
  private handleTouchEvent(
    event: any,
    state: 'start' | 'move' | 'end' | 'cancel'
  ): void {
    this.stats.touchEvents++;

    const touches: TouchPoint[] = [];
    const changedTouches: TouchPoint[] = [];

    // 모든 터치 포인트 처리
    for (let i = 0; i < event.touches.length; i++) {
      const touch = event.touches[i];
      const touchPoint: TouchPoint = {
        id: touch.identifier,
        position: new Vector2(touch.clientX, touch.clientY),
        pressure: (touch as any).force || 1.0,
        radius: new Vector2(
          (touch as any).radiusX || 1,
          (touch as any).radiusY || 1
        ),
        timestamp: performance.now(),
      };

      touches.push(touchPoint);
      if (state === 'start' || state === 'move') {
        this.touchState.updateTouch(touchPoint);
      }
    }

    // 변경된 터치 포인트 처리
    for (let i = 0; i < event.changedTouches.length; i++) {
      const touch = event.changedTouches[i];
      const touchPoint: TouchPoint = {
        id: touch.identifier,
        position: new Vector2(touch.clientX, touch.clientY),
        pressure: (touch as any).force || 1.0,
        radius: new Vector2(
          (touch as any).radiusX || 1,
          (touch as any).radiusY || 1
        ),
        timestamp: performance.now(),
      };

      changedTouches.push(touchPoint);

      if (state === 'end' || state === 'cancel') {
        this.touchState.removeTouch(touchPoint.id);
      }
    }

    const eventData: TouchEventData = {
      touches,
      changedTouches,
      state,
      timestamp: performance.now(),
    };

    let eventType: EventType;
    switch (state) {
      case 'start':
        eventType = EventType.TOUCH_START;
        break;
      case 'end':
        eventType = EventType.TOUCH_END;
        break;
      default:
        eventType = EventType.TOUCH_START; // 기본값
    }

    const inputEvent: IEvent = {
      type: eventType,
      target: this,
      data: eventData,
      timestamp: performance.now(),
    };

    this.eventManager.emitEvent(inputEvent);
    event.preventDefault();
  }

  /**
   * 게임패드 상태 폴링
   */
  private updateGamepads(): void {
    if (
      typeof globalThis !== 'undefined' &&
      globalThis.navigator &&
      (globalThis.navigator as any).getGamepads
    ) {
      const gamepads = (globalThis.navigator as any).getGamepads();

      for (let i = 0; i < gamepads.length; i++) {
        const gamepad = gamepads[i];
        if (!gamepad) continue;

        this.stats.gamepadPolls++;

        const gamepadState: GamepadState = {
          id: gamepad.id,
          index: gamepad.index,
          connected: gamepad.connected,
          buttons: {},
          axes: {},
          timestamp: performance.now(),
        };

        // 버튼 상태 업데이트
        for (let j = 0; j < gamepad.buttons.length; j++) {
          const button = gamepad.buttons[j];
          const buttonEnum = j as GamepadButton;

          if (button.pressed) {
            gamepadState.buttons[buttonEnum] = InputState.DOWN;
          } else {
            gamepadState.buttons[buttonEnum] = InputState.UP;
          }
        }

        // 축 상태 업데이트
        for (let j = 0; j < gamepad.axes.length; j++) {
          const axisEnum = j as GamepadAxis;
          gamepadState.axes[axisEnum] = gamepad.axes[j];
        }

        this.gamepadStates.set(i, gamepadState);
      }
    }
  }

  /**
   * 입력 액션 업데이트
   */
  private updateInputActions(): void {
    const context = this.inputContexts.get(this.activeContext);
    if (!context || !context.enabled) return;

    for (const [actionName, binding] of context.bindings) {
      let isActive = false;
      let value = 0;

      // 키보드 입력 확인
      if (binding.keys) {
        for (const keyCode of binding.keys) {
          if (this.keyboardState.isKeyDown(keyCode)) {
            isActive = true;
            value = 1.0;
            break;
          }
        }
      }

      // 마우스 입력 확인
      if (!isActive && binding.mouseButtons) {
        for (const mouseButton of binding.mouseButtons) {
          if (this.mouseState.isButtonDown(mouseButton)) {
            isActive = true;
            value = 1.0;
            break;
          }
        }
      }

      // 게임패드 입력 확인
      if (!isActive && binding.gamepadButtons) {
        for (const gamepadState of this.gamepadStates.values()) {
          if (!gamepadState.connected) continue;

          for (const gamepadButton of binding.gamepadButtons) {
            const buttonState = gamepadState.buttons[gamepadButton];
            if (
              buttonState === InputState.DOWN ||
              buttonState === InputState.PRESSED
            ) {
              isActive = true;
              value = 1.0;
              break;
            }
          }

          if (isActive) break;
        }
      }

      // 액션 상태 업데이트
      const currentAction = this.inputActions.get(actionName);
      const newState = isActive
        ? currentAction?.state === InputState.DOWN
          ? InputState.DOWN
          : InputState.PRESSED
        : currentAction?.state === InputState.DOWN ||
            currentAction?.state === InputState.PRESSED
          ? InputState.RELEASED
          : InputState.UP;

      this.inputActions.set(actionName, {
        name: actionName,
        state: newState,
        value,
        timestamp: performance.now(),
      });
    }
  }

  /**
   * 메인 업데이트 함수
   */
  update(): void {
    const startTime = performance.now();

    this.keyboardState.update();
    this.mouseState.update();
    this.updateGamepads();
    this.updateInputActions();

    const endTime = performance.now();
    this.stats.lastUpdateTime = endTime - startTime;
    this.stats.totalUpdateTime += this.stats.lastUpdateTime;
    this.stats.updateCount++;
  }

  // 공용 API 메서드들

  /**
   * 키 상태 확인
   */
  isKeyPressed(keyCode: KeyCode): boolean {
    return this.keyboardState.isKeyPressed(keyCode);
  }

  isKeyDown(keyCode: KeyCode): boolean {
    return this.keyboardState.isKeyDown(keyCode);
  }

  isKeyReleased(keyCode: KeyCode): boolean {
    return this.keyboardState.isKeyReleased(keyCode);
  }

  /**
   * 마우스 상태 확인
   */
  isMouseButtonPressed(button: MouseButton): boolean {
    return this.mouseState.isButtonPressed(button);
  }

  isMouseButtonDown(button: MouseButton): boolean {
    return this.mouseState.isButtonDown(button);
  }

  isMouseButtonReleased(button: MouseButton): boolean {
    return this.mouseState.isButtonReleased(button);
  }

  getMousePosition(): Vector2 {
    return this.mouseState.position.clone();
  }

  getMouseDelta(): Vector2 {
    return this.mouseState.delta.clone();
  }

  getMouseWheelDelta(): Vector2 {
    return this.mouseState.wheelDelta.clone();
  }

  /**
   * 터치 상태 확인
   */
  getTouchCount(): number {
    return this.touchState.getTouchCount();
  }

  getTouch(touchId: number): TouchPoint | undefined {
    return this.touchState.getTouch(touchId);
  }

  getAllTouches(): TouchPoint[] {
    return this.touchState.getAllTouches();
  }

  /**
   * 게임패드 상태 확인
   */
  getGamepadState(gamepadIndex: number): GamepadState | undefined {
    return this.gamepadStates.get(gamepadIndex);
  }

  getConnectedGamepads(): GamepadState[] {
    return Array.from(this.gamepadStates.values()).filter(
      state => state.connected
    );
  }

  /**
   * 입력 컨텍스트 관리
   */
  createInputContext(name: string, priority: number = 0): InputContext {
    const context: InputContext = {
      name,
      bindings: new Map(),
      enabled: true,
      priority,
    };

    this.inputContexts.set(name, context);
    return context;
  }

  setActiveContext(contextName: string): void {
    if (this.inputContexts.has(contextName)) {
      this.activeContext = contextName;
    }
  }

  addInputBinding(
    contextName: string,
    actionName: string,
    binding: Omit<InputBinding, 'name'>
  ): void {
    const context = this.inputContexts.get(contextName);
    if (!context) return;

    const fullBinding: InputBinding = {
      name: actionName,
      ...binding,
    };

    context.bindings.set(actionName, fullBinding);
  }

  /**
   * 입력 액션 확인
   */
  isActionPressed(actionName: string): boolean {
    const action = this.inputActions.get(actionName);
    return action?.state === InputState.PRESSED || false;
  }

  isActionDown(actionName: string): boolean {
    const action = this.inputActions.get(actionName);
    return (
      action?.state === InputState.DOWN ||
      action?.state === InputState.PRESSED ||
      false
    );
  }

  isActionReleased(actionName: string): boolean {
    const action = this.inputActions.get(actionName);
    return action?.state === InputState.RELEASED || false;
  }

  getActionValue(actionName: string): number {
    const action = this.inputActions.get(actionName);
    return action?.value || 0;
  }

  /**
   * 성능 통계
   */
  getStats() {
    return {
      ...this.stats,
      averageUpdateTime:
        this.stats.updateCount > 0
          ? this.stats.totalUpdateTime / this.stats.updateCount
          : 0,
      activeContexts: Array.from(this.inputContexts.values()).filter(
        ctx => ctx.enabled
      ).length,
      totalActions: this.inputActions.size,
      connectedGamepads: this.getConnectedGamepads().length,
    };
  }

  /**
   * 정리
   */
  cleanup(): void {
    // 이벤트 리스너 제거
    if (typeof globalThis !== 'undefined' && globalThis.window) {
      const win = globalThis.window as any;
      for (const [eventType, handler] of this.eventListeners) {
        win.removeEventListener(eventType, handler);
      }
    }

    this.eventListeners.clear();
    this.inputContexts.clear();
    this.inputActions.clear();
    this.gamepadStates.clear();
    this.touchState.clear();
  }
}
