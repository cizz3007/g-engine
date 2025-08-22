import { Vector2 } from '../math/Vector2';

/**
 * 키보드 키 코드 열거형
 */
export enum KeyCode {
  // 알파벳
  A = 'KeyA',
  B = 'KeyB',
  C = 'KeyC',
  D = 'KeyD',
  E = 'KeyE',
  F = 'KeyF',
  G = 'KeyG',
  H = 'KeyH',
  I = 'KeyI',
  J = 'KeyJ',
  K = 'KeyK',
  L = 'KeyL',
  M = 'KeyM',
  N = 'KeyN',
  O = 'KeyO',
  P = 'KeyP',
  Q = 'KeyQ',
  R = 'KeyR',
  S = 'KeyS',
  T = 'KeyT',
  U = 'KeyU',
  V = 'KeyV',
  W = 'KeyW',
  X = 'KeyX',
  Y = 'KeyY',
  Z = 'KeyZ',

  // 숫자
  DIGIT0 = 'Digit0',
  DIGIT1 = 'Digit1',
  DIGIT2 = 'Digit2',
  DIGIT3 = 'Digit3',
  DIGIT4 = 'Digit4',
  DIGIT5 = 'Digit5',
  DIGIT6 = 'Digit6',
  DIGIT7 = 'Digit7',
  DIGIT8 = 'Digit8',
  DIGIT9 = 'Digit9',

  // 화살표 키
  ARROW_UP = 'ArrowUp',
  ARROW_DOWN = 'ArrowDown',
  ARROW_LEFT = 'ArrowLeft',
  ARROW_RIGHT = 'ArrowRight',

  // 기능키
  F1 = 'F1',
  F2 = 'F2',
  F3 = 'F3',
  F4 = 'F4',
  F5 = 'F5',
  F6 = 'F6',
  F7 = 'F7',
  F8 = 'F8',
  F9 = 'F9',
  F10 = 'F10',
  F11 = 'F11',
  F12 = 'F12',

  // 특수키
  SPACE = 'Space',
  ENTER = 'Enter',
  ESCAPE = 'Escape',
  TAB = 'Tab',
  SHIFT_LEFT = 'ShiftLeft',
  SHIFT_RIGHT = 'ShiftRight',
  CTRL_LEFT = 'ControlLeft',
  CTRL_RIGHT = 'ControlRight',
  ALT_LEFT = 'AltLeft',
  ALT_RIGHT = 'AltRight',
  BACKSPACE = 'Backspace',
  DELETE = 'Delete',
  HOME = 'Home',
  END = 'End',
  PAGE_UP = 'PageUp',
  PAGE_DOWN = 'PageDown',

  // 기타
  COMMA = 'Comma',
  PERIOD = 'Period',
  SLASH = 'Slash',
  SEMICOLON = 'Semicolon',
  QUOTE = 'Quote',
  BRACKET_LEFT = 'BracketLeft',
  BRACKET_RIGHT = 'BracketRight',
  BACKSLASH = 'Backslash',
  MINUS = 'Minus',
  EQUAL = 'Equal',
  BACKQUOTE = 'Backquote',
}

/**
 * 마우스 버튼 열거형
 */
export enum MouseButton {
  LEFT = 0,
  MIDDLE = 1,
  RIGHT = 2,
  BACK = 3,
  FORWARD = 4,
}

/**
 * 입력 상태 열거형
 */
export enum InputState {
  UP = 'up', // 눌리지 않음
  PRESSED = 'pressed', // 이번 프레임에 눌림
  DOWN = 'down', // 계속 눌려있음
  RELEASED = 'released', // 이번 프레임에 떨어짐
}

/**
 * 키보드 입력 이벤트 데이터
 */
export interface KeyboardEventData {
  keyCode: KeyCode;
  state: InputState;
  repeat: boolean;
  timestamp: number;
  modifiers: {
    shift: boolean;
    ctrl: boolean;
    alt: boolean;
    meta: boolean;
  };
}

/**
 * 마우스 입력 이벤트 데이터
 */
export interface MouseEventData {
  button?: MouseButton;
  position: Vector2;
  delta?: Vector2;
  state?: InputState;
  timestamp: number;
  modifiers: {
    shift: boolean;
    ctrl: boolean;
    alt: boolean;
    meta: boolean;
  };
}

/**
 * 터치 포인트 정보
 */
export interface TouchPoint {
  id: number;
  position: Vector2;
  pressure: number;
  radius: Vector2;
  timestamp: number;
}

/**
 * 터치 입력 이벤트 데이터
 */
export interface TouchEventData {
  touches: TouchPoint[];
  changedTouches: TouchPoint[];
  state: 'start' | 'move' | 'end' | 'cancel';
  timestamp: number;
}

/**
 * 게임패드 버튼 열거형
 */
export enum GamepadButton {
  A = 0,
  B = 1,
  X = 2,
  Y = 3,
  LEFT_BUMPER = 4,
  RIGHT_BUMPER = 5,
  LEFT_TRIGGER = 6,
  RIGHT_TRIGGER = 7,
  BACK = 8,
  START = 9,
  LEFT_STICK = 10,
  RIGHT_STICK = 11,
  DPAD_UP = 12,
  DPAD_DOWN = 13,
  DPAD_LEFT = 14,
  DPAD_RIGHT = 15,
  HOME = 16,
}

/**
 * 게임패드 축 열거형
 */
export enum GamepadAxis {
  LEFT_STICK_X = 0,
  LEFT_STICK_Y = 1,
  RIGHT_STICK_X = 2,
  RIGHT_STICK_Y = 3,
}

/**
 * 게임패드 상태
 */
export interface GamepadState {
  id: string;
  index: number;
  connected: boolean;
  buttons: { [key in GamepadButton]?: InputState };
  axes: { [key in GamepadAxis]?: number };
  timestamp: number;
}

/**
 * 입력 바인딩 정보
 */
export interface InputBinding {
  name: string;
  keys?: KeyCode[];
  mouseButtons?: MouseButton[];
  gamepadButtons?: GamepadButton[];
  description?: string;
}

/**
 * 입력 액션 상태
 */
export interface InputAction {
  name: string;
  state: InputState;
  value: number; // 0.0 ~ 1.0
  timestamp: number;
}

/**
 * 입력 컨텍스트 (다른 게임 상태에서 다른 입력 처리)
 */
export interface InputContext {
  name: string;
  bindings: Map<string, InputBinding>;
  enabled: boolean;
  priority: number;
}
