# G-Engine 이벤트 시스템 설계

## 🎯 GameMaker 이벤트 시스템 분석

### 1. GameMaker 이벤트 타입

#### 1.1 생명주기 이벤트

- **Create Event**: 인스턴스 생성 시 한 번 실행
- **Destroy Event**: 인스턴스 파괴 시 한 번 실행
- **Clean Up Event**: 인스턴스 정리 시 실행

#### 1.2 게임 루프 이벤트

- **Step Event**: 매 프레임 실행
  - Begin Step: 업데이트 전 실행
  - Step: 메인 업데이트 로직
  - End Step: 업데이트 후 실행
- **Draw Event**: 렌더링 시 실행
  - Begin Draw: 렌더링 전 실행
  - Draw: 메인 렌더링 로직
  - End Draw: 렌더링 후 실행
  - Draw GUI: UI 렌더링

#### 1.3 타이머 이벤트

- **Alarm 0-11**: 12개의 독립적인 타이머
- **Timer Functions**: 타이머 설정/해제

#### 1.4 입력 이벤트

- **Keyboard Events**: 키 입력 감지
- **Mouse Events**: 마우스 입력 감지
- **Touch Events**: 터치 입력 감지
- **Gamepad Events**: 게임패드 입력 감지

#### 1.5 충돌 이벤트

- **Collision Events**: 다른 오브젝트와 충돌 시
- **Outside Room Events**: 룸 밖으로 나갈 때
- **Boundary Events**: 경계에 닿았을 때

#### 1.6 기타 이벤트

- **Animation End**: 애니메이션 완료 시
- **Path End**: 경로 완료 시
- **No More Lives**: 생명력 소진 시
- **No More Health**: 체력 소진 시

## 🚀 G-Engine 이벤트 시스템 설계

### 1. 이벤트 시스템 아키텍처

```typescript
// 이벤트 타입 정의
enum EventType {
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
interface IEvent {
  type: EventType;
  target: GameObject;
  data?: any;
  timestamp: number;
}

// 이벤트 리스너 인터페이스
interface IEventListener {
  onEvent(event: IEvent): void;
  priority?: number;
}
```

### 2. 이벤트 매니저 설계

```typescript
export class EventManager {
  private static instance: EventManager;
  private eventQueue: IEvent[] = [];
  private listeners: Map<EventType, IEventListener[]> = new Map();
  private isProcessing = false;

  // 싱글톤 패턴
  public static getInstance(): EventManager {
    if (!EventManager.instance) {
      EventManager.instance = new EventManager();
    }
    return EventManager.instance;
  }

  // 이벤트 등록
  public addEventListener(type: EventType, listener: IEventListener): void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, []);
    }
    this.listeners.get(type)!.push(listener);

    // 우선순위별 정렬
    this.listeners
      .get(type)!
      .sort((a, b) => (b.priority || 0) - (a.priority || 0));
  }

  // 이벤트 제거
  public removeEventListener(type: EventType, listener: IEventListener): void {
    const typeListeners = this.listeners.get(type);
    if (typeListeners) {
      const index = typeListeners.indexOf(listener);
      if (index > -1) {
        typeListeners.splice(index, 1);
      }
    }
  }

  // 이벤트 발생
  public emitEvent(event: IEvent): void {
    this.eventQueue.push(event);

    // 즉시 처리 모드
    if (!this.isProcessing) {
      this.processEvents();
    }
  }

  // 이벤트 처리
  private processEvents(): void {
    this.isProcessing = true;

    while (this.eventQueue.length > 0) {
      const event = this.eventQueue.shift()!;
      this.dispatchEvent(event);
    }

    this.isProcessing = false;
  }

  // 이벤트 디스패치
  private dispatchEvent(event: IEvent): void {
    const typeListeners = this.listeners.get(event.type);
    if (typeListeners) {
      for (const listener of typeListeners) {
        try {
          listener.onEvent(event);
        } catch (error) {
          console.error(`Event listener error for ${event.type}:`, error);
        }
      }
    }
  }

  // 이벤트 큐 비우기
  public clearEventQueue(): void {
    this.eventQueue = [];
  }

  // 통계 정보
  public getStats(): { queueSize: number; listenerCount: number } {
    let totalListeners = 0;
    for (const listeners of this.listeners.values()) {
      totalListeners += listeners.length;
    }

    return {
      queueSize: this.eventQueue.length,
      listenerCount: totalListeners,
    };
  }
}
```

### 3. GameObject 이벤트 통합

```typescript
export abstract class GameObject {
  protected eventManager: EventManager;
  protected eventListeners: Map<EventType, IEventListener> = new Map();

  constructor() {
    this.eventManager = EventManager.getInstance();
    this.setupDefaultEvents();
  }

  // 기본 이벤트 설정
  private setupDefaultEvents(): void {
    // 생명주기 이벤트
    this.addEventListener(EventType.CREATE, {
      onEvent: event => this.onCreate(event),
    });

    this.addEventListener(EventType.DESTROY, {
      onEvent: event => this.onDestroy(event),
    });

    // 게임 루프 이벤트
    this.addEventListener(EventType.STEP, {
      onEvent: event => this.onStep(event),
    });

    this.addEventListener(EventType.DRAW, {
      onEvent: event => this.onDraw(event),
    });
  }

  // 이벤트 리스너 등록
  protected addEventListener(type: EventType, listener: IEventListener): void {
    this.eventListeners.set(type, listener);
    this.eventManager.addEventListener(type, listener);
  }

  // 이벤트 발생
  protected emitEvent(type: EventType, data?: any): void {
    this.eventManager.emitEvent({
      type,
      target: this,
      data,
      timestamp: performance.now(),
    });
  }

  // 생명주기 메서드들 (오버라이드 가능)
  protected onCreate(event: IEvent): void {}
  protected onDestroy(event: IEvent): void {}
  protected onStep(event: IEvent): void {}
  protected onDraw(event: IEvent): void {}

  // 오브젝트 파괴 시 정리
  public destroy(): void {
    // 이벤트 리스너 제거
    for (const [type, listener] of this.eventListeners) {
      this.eventManager.removeEventListener(type, listener);
    }
    this.eventListeners.clear();

    // 파괴 이벤트 발생
    this.emitEvent(EventType.DESTROY);
  }
}
```

### 4. 타이머 시스템 설계

```typescript
export class AlarmSystem {
  private alarms: Map<number, Alarm> = new Map();
  private nextAlarmId = 0;

  // 알람 생성
  public createAlarm(delay: number, callback: () => void): number {
    const id = this.nextAlarmId++;
    const alarm = new Alarm(id, delay, callback);
    this.alarms.set(id, alarm);
    return id;
  }

  // 알람 제거
  public removeAlarm(id: number): boolean {
    return this.alarms.delete(id);
  }

  // 알람 업데이트
  public update(deltaTime: number): void {
    for (const [id, alarm] of this.alarms) {
      if (alarm.update(deltaTime)) {
        // 알람 완료
        alarm.execute();
        this.alarms.delete(id);
      }
    }
  }

  // 알람 상태 확인
  public isAlarmActive(id: number): boolean {
    return this.alarms.has(id);
  }

  // 알람 시간 설정
  public setAlarm(id: number, delay: number): void {
    const alarm = this.alarms.get(id);
    if (alarm) {
      alarm.setDelay(delay);
    }
  }
}

class Alarm {
  constructor(
    public id: number,
    private delay: number,
    private callback: () => void
  ) {}

  private elapsed = 0;

  public update(deltaTime: number): boolean {
    this.elapsed += deltaTime;
    return this.elapsed >= this.delay;
  }

  public execute(): void {
    this.callback();
  }

  public setDelay(delay: number): void {
    this.delay = delay;
    this.elapsed = 0;
  }
}
```

### 5. 성능 최적화 전략

#### 5.1 이벤트 풀링

```typescript
export class EventPool {
  private static eventPool: IEvent[] = [];
  private static poolSize = 100;

  static getEvent(): IEvent {
    if (this.eventPool.length > 0) {
      return this.eventPool.pop()!;
    }
    return {
      type: EventType.CUSTOM,
      target: null!,
      data: undefined,
      timestamp: 0,
    };
  }

  static returnEvent(event: IEvent): void {
    if (this.eventPool.length < this.poolSize) {
      // 이벤트 객체 재사용
      event.target = null!;
      event.data = undefined;
      this.eventPool.push(event);
    }
  }
}
```

#### 5.2 이벤트 배치 처리

```typescript
export class EventBatcher {
  private batchSize = 10;
  private currentBatch: IEvent[] = [];

  public addToBatch(event: IEvent): void {
    this.currentBatch.push(event);

    if (this.currentBatch.length >= this.batchSize) {
      this.processBatch();
    }
  }

  private processBatch(): void {
    // 배치 단위로 이벤트 처리
    for (const event of this.currentBatch) {
      EventManager.getInstance().emitEvent(event);
    }
    this.currentBatch = [];
  }
}
```

## 🎮 구현 계획

### Phase 1: 기본 이벤트 시스템

- [ ] EventManager 클래스 구현
- [ ] 기본 이벤트 타입 정의
- [ ] GameObject 이벤트 통합

### Phase 2: 고급 이벤트 기능

- [ ] 타이머/알람 시스템
- [ ] 충돌 이벤트 시스템
- [ ] 입력 이벤트 시스템

### Phase 3: 최적화

- [ ] 이벤트 풀링 시스템
- [ ] 배치 처리 시스템
- [ ] 성능 모니터링

이 설계를 바탕으로 GameMaker와 유사한 이벤트 시스템을 구현하여 G-Engine의 핵심 기능을 완성하겠습니다! 🚀✨
