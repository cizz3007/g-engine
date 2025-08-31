/**
 * G-Engine 이벤트 시스템
 * GameMaker의 이벤트 시스템을 참고하여 설계
 */

// 이벤트 타입 정의
export enum EventType {
  // 생명주기 이벤트
  CREATE = 'create',
  DESTROY = 'destroy',
  CLEANUP = 'cleanup',

  // 게임 루프 이벤트
  BEGIN_STEP = 'begin_step',
  STEP = 'step',
  END_STEP = 'end_step',
  BEGIN_DRAW = 'begin_draw',
  DRAW = 'draw',
  END_DRAW = 'end_draw',
  DRAW_GUI = 'draw_gui',

  // 타이머 이벤트
  ALARM = 'alarm',

  // 입력 이벤트
  KEY_PRESSED = 'key_pressed',
  KEY_RELEASED = 'key_released',
  MOUSE_PRESSED = 'mouse_pressed',
  MOUSE_RELEASED = 'mouse_released',
  TOUCH_START = 'touch_start',
  TOUCH_END = 'touch_end',

  // 충돌 이벤트
  COLLISION = 'collision',
  OUTSIDE_ROOM = 'outside_room',
  BOUNDARY = 'boundary',

  // 커스텀 이벤트
  CUSTOM = 'custom',
}

// 이벤트 인터페이스
export interface IEvent {
  type: EventType;
  target: any; // GameObject 타입을 나중에 정의
  data?: any;
  timestamp: number;
}

// 이벤트 리스너 인터페이스
export interface IEventListener {
  onEvent(event: IEvent): void;
  priority?: number;
}

/**
 * 이벤트 매니저 클래스
 * 싱글톤 패턴으로 구현하여 전역 이벤트 관리
 */
export class EventManager {
  private static instance: EventManager;
  private eventQueue: IEvent[] = [];
  private listeners: Map<EventType, IEventListener[]> = new Map();
  private isProcessing = false;
  private eventStats = {
    totalEvents: 0,
    totalListeners: 0,
    eventsThisFrame: 0,
  };

  private constructor() {
    // 프라이빗 생성자로 싱글톤 보장
  }

  /**
   * 싱글톤 인스턴스 반환
   */
  public static getInstance(): EventManager {
    if (!EventManager.instance) {
      EventManager.instance = new EventManager();
    }
    return EventManager.instance;
  }

  /**
   * 이벤트 리스너 등록
   * @param type 이벤트 타입
   * @param listener 이벤트 리스너
   */
  public addEventListener(type: EventType, listener: IEventListener): void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, []);
    }

    const typeListeners = this.listeners.get(type)!;
    typeListeners.push(listener);

    // 우선순위별 정렬 (높은 우선순위가 먼저 실행)
    typeListeners.sort((a, b) => (b.priority || 0) - (a.priority || 0));

    this.eventStats.totalListeners++;
  }

  /**
   * 문자열 기반 이벤트 리스너 등록 (간편한 사용을 위한 메서드)
   * @param eventName 이벤트 이름
   * @param callback 콜백 함수
   */
  public on(eventName: string, callback: (data?: any) => void): void {
    const listener: IEventListener = {
      onEvent: (event: IEvent) => {
        if (event.type === EventType.CUSTOM && event.data?.name === eventName) {
          callback(event.data);
        }
      }
    };
    
    this.addEventListener(EventType.CUSTOM, listener);
  }

  /**
   * 문자열 기반 이벤트 발생 (간편한 사용을 위한 메서드)
   * @param eventName 이벤트 이름
   * @param data 이벤트 데이터
   */
  public emit(eventName: string, data?: any): void {
    const event: IEvent = {
      type: EventType.CUSTOM,
      target: null,
      data: { name: eventName, ...data },
      timestamp: Date.now()
    };
    
    this.queueEvent(event);
  }

  /**
   * 이벤트 리스너 제거
   * @param type 이벤트 타입
   * @param listener 제거할 리스너
   */
  public removeEventListener(
    type: EventType,
    listener: IEventListener
  ): boolean {
    const typeListeners = this.listeners.get(type);
    if (typeListeners) {
      const index = typeListeners.indexOf(listener);
      if (index > -1) {
        typeListeners.splice(index, 1);
        this.eventStats.totalListeners--;
        return true;
      }
    }
    return false;
  }

  /**
   * 이벤트 발생
   * @param event 발생할 이벤트
   */
  public emitEvent(event: IEvent): void {
    this.eventQueue.push(event);
    this.eventStats.totalEvents++;
    this.eventStats.eventsThisFrame++;

    // 즉시 처리 모드 (성능 최적화)
    if (!this.isProcessing) {
      this.processEvents();
    }
  }

  /**
   * 이벤트 큐에 추가 (비동기 처리)
   * @param event 큐에 추가할 이벤트
   */
  public queueEvent(event: IEvent): void {
    this.eventQueue.push(event);
    this.eventStats.totalEvents++;
    this.eventStats.eventsThisFrame++;

    // 즉시 처리 모드 (성능 최적화)
    if (!this.isProcessing) {
      this.processEvents();
    }
  }

  /**
   * 이벤트 큐 처리
   */
  private processEvents(): void {
    this.isProcessing = true;

    while (this.eventQueue.length > 0) {
      const event = this.eventQueue.shift()!;
      this.dispatchEvent(event);
    }

    this.isProcessing = false;
  }

  /**
   * 이벤트 디스패치
   * @param event 디스패치할 이벤트
   */
  private dispatchEvent(event: IEvent): void {
    const typeListeners = this.listeners.get(event.type);
    if (typeListeners && typeListeners.length > 0) {
      for (const listener of typeListeners) {
        try {
          listener.onEvent(event);
        } catch (error) {
          console.error(`Event listener error for ${event.type}:`, error);
        }
      }
    }
  }

  /**
   * 프레임 시작 시 호출 (통계 초기화)
   */
  public onFrameStart(): void {
    this.eventStats.eventsThisFrame = 0;
  }

  /**
   * 이벤트 큐 비우기
   */
  public clearEventQueue(): void {
    this.eventQueue = [];
  }

  /**
   * 특정 타입의 모든 리스너 제거
   * @param type 이벤트 타입
   */
  public clearEventListeners(type: EventType): void {
    const typeListeners = this.listeners.get(type);
    if (typeListeners) {
      this.eventStats.totalListeners -= typeListeners.length;
      typeListeners.length = 0;
    }
  }

  /**
   * 모든 이벤트 리스너 제거
   */
  public clearAllEventListeners(): void {
    this.listeners.clear();
    this.eventStats.totalListeners = 0;
  }

  /**
   * 이벤트 통계 가져오기
   */
  public getStats(): {
    totalEvents: number;
    totalListeners: number;
    eventsThisFrame: number;
    queueLength: number;
  } {
    return {
      totalEvents: this.eventStats.totalEvents,
      totalListeners: this.eventStats.totalListeners,
      eventsThisFrame: this.eventStats.eventsThisFrame,
      queueLength: this.eventQueue.length,
    };
  }

  /**
   * 특정 타입의 리스너 개수 가져오기
   * @param type 이벤트 타입
   */
  public getListenerCount(type: EventType): number {
    const typeListeners = this.listeners.get(type);
    return typeListeners ? typeListeners.length : 0;
  }

  /**
   * 이벤트 큐가 비어있는지 확인
   */
  public isEventQueueEmpty(): boolean {
    return this.eventQueue.length === 0;
  }

  /**
   * 이벤트 처리 중인지 확인
   */
  public isProcessingEvents(): boolean {
    return this.isProcessing;
  }
}
