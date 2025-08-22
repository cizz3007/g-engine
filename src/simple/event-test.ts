/**
 * G-Engine 이벤트 시스템 테스트
 * EventManager와 AlarmSystem의 기본 기능을 테스트
 */

import { AlarmSystem } from '../core/AlarmSystem';
import { EventManager, EventType, IEvent } from '../core/EventManager';

console.log('🎮 G-Engine 이벤트 시스템 테스트를 시작합니다!');

// 테스트용 간단한 게임 오브젝트 클래스
class TestGameObject {
  public name: string;
  public eventCount: number = 0;
  private eventManager: EventManager;

  constructor(name: string) {
    this.name = name;
    this.eventManager = EventManager.getInstance();
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    // CREATE 이벤트 리스너
    this.eventManager.addEventListener(EventType.CREATE, {
      onEvent: () => this.onCreate(),
      priority: 1,
    });

    // STEP 이벤트 리스너
    this.eventManager.addEventListener(EventType.STEP, {
      onEvent: () => this.onStep(),
      priority: 0,
    });

    // CUSTOM 이벤트 리스너
    this.eventManager.addEventListener(EventType.CUSTOM, {
      onEvent: (event: IEvent) => this.onCustomEvent(event),
      priority: 2,
    });
  }

  private onCreate(): void {
    console.log(`🎯 ${this.name}: CREATE 이벤트 수신!`);
    this.eventCount++;
  }

  private onStep(): void {
    console.log(
      `🔄 ${this.name}: STEP 이벤트 수신! (프레임: ${this.eventCount})`
    );
    this.eventCount++;
  }

  private onCustomEvent(event: IEvent): void {
    console.log(`✨ ${this.name}: 커스텀 이벤트 수신! 데이터:`, event.data);
    this.eventCount++;
  }

  // 커스텀 이벤트 발생
  public triggerCustomEvent(data: any): void {
    this.eventManager.emitEvent({
      type: EventType.CUSTOM,
      target: this,
      data,
      timestamp: performance.now(),
    });
  }

  // CREATE 이벤트 발생
  public triggerCreateEvent(): void {
    this.eventManager.emitEvent({
      type: EventType.CREATE,
      target: this,
      timestamp: performance.now(),
    });
  }
}

// 테스트 실행 함수
function runEventSystemTest(): void {
  console.log('\n=== G-Engine 이벤트 시스템 테스트 ===\n');

  // 이벤트 매니저 인스턴스 가져오기
  const eventManager = EventManager.getInstance();

  // 테스트 게임 오브젝트들 생성
  const player = new TestGameObject('Player');
  const enemy = new TestGameObject('Enemy');
  const item = new TestGameObject('Item');

  console.log('📋 게임 오브젝트들이 생성되었습니다.\n');

  // CREATE 이벤트 발생
  console.log('🚀 CREATE 이벤트들을 발생시킵니다...');
  player.triggerCreateEvent();
  enemy.triggerCreateEvent();
  item.triggerCreateEvent();

  console.log('\n🔄 STEP 이벤트들을 발생시킵니다...');
  // STEP 이벤트들 발생 (게임 루프 시뮬레이션)
  for (let i = 0; i < 3; i++) {
    eventManager.emitEvent({
      type: EventType.STEP,
      target: null,
      data: { frame: i + 1 },
      timestamp: performance.now(),
    });
  }

  console.log('\n✨ 커스텀 이벤트들을 발생시킵니다...');
  // 커스텀 이벤트들 발생
  player.triggerCustomEvent({ action: 'attack', damage: 25 });
  enemy.triggerCustomEvent({ action: 'defend', shield: 10 });
  item.triggerCustomEvent({ action: 'collect', points: 100 });

  // 이벤트 통계 출력
  console.log('\n📊 이벤트 시스템 통계:');
  const stats = eventManager.getStats();
  console.log(`- 이벤트 큐 크기: ${stats.queueSize}`);
  console.log(`- 총 리스너 수: ${stats.listenerCount}`);
  console.log(`- 총 이벤트 수: ${stats.totalEvents}`);
  console.log(`- 이번 프레임 이벤트 수: ${stats.eventsThisFrame}`);

  // 각 오브젝트의 이벤트 수 출력
  console.log('\n🎯 각 오브젝트별 이벤트 수신 현황:');
  console.log(`- Player: ${player.eventCount}개 이벤트`);
  console.log(`- Enemy: ${enemy.eventCount}개 이벤트`);
  console.log(`- Item: ${item.eventCount}개 이벤트`);
}

// 알람 시스템 테스트 함수
function runAlarmSystemTest(): void {
  console.log('\n=== G-Engine 알람 시스템 테스트 ===\n');

  const alarmSystem = AlarmSystem.getInstance();

  console.log('⏰ 알람들을 설정합니다...');

  // 일반 알람 설정
  const alarm1 = alarmSystem.createAlarm(2.0, () => {
    console.log('🔔 알람 1이 울렸습니다! (2초 후)');
  });

  // 반복 알람 설정
  const alarm2 = alarmSystem.createAlarm(
    1.0,
    () => {
      console.log('🔄 반복 알람 2가 울렸습니다! (1초마다)');
    },
    true,
    3
  ); // 3번 반복

  // GameMaker 스타일 알람 슬롯 설정
  alarmSystem.setAlarm(0, 3.0, () => {
    console.log('🎮 알람 슬롯 0이 울렸습니다! (3초 후)');
  });

  alarmSystem.setAlarm(1, 1.5, () => {
    console.log('🎮 알람 슬롯 1이 울렸습니다! (1.5초 후)');
  });

  console.log(`\n📋 설정된 알람들:`);
  console.log(`- 일반 알람 ID ${alarm1}: 2초 후 실행`);
  console.log(`- 반복 알람 ID ${alarm2}: 1초마다 3번 실행`);
  console.log(`- 슬롯 0: 3초 후 실행`);
  console.log(`- 슬롯 1: 1.5초 후 실행`);

  // 알람 시스템 통계 출력
  const alarmStats = alarmSystem.getStats();
  console.log(`\n📊 알람 시스템 통계:`);
  console.log(`- 총 알람 수: ${alarmStats.totalAlarms}`);
  console.log(`- 활성 알람 수: ${alarmStats.activeAlarms}`);
  console.log(`- 활성 슬롯 수: ${alarmStats.activeSlots}`);

  // 알람 시뮬레이션 (실제로는 게임 루프에서 호출됨)
  console.log('\n⏱️ 알람 시뮬레이션을 시작합니다...');

  let simulationTime = 0;
  const maxSimulationTime = 5.0; // 5초까지 시뮬레이션
  const timeStep = 0.1; // 0.1초씩 진행

  const simulationInterval = setInterval(() => {
    simulationTime += timeStep;

    // 알람 시스템 업데이트
    alarmSystem.update(timeStep);

    if (simulationTime >= maxSimulationTime) {
      clearInterval(simulationInterval);
      console.log('\n✅ 알람 시뮬레이션이 완료되었습니다!');

      // 최종 통계 출력
      const finalStats = alarmSystem.getStats();
      console.log(`\n📊 최종 알람 시스템 통계:`);
      console.log(`- 총 알람 수: ${finalStats.totalAlarms}`);
      console.log(`- 활성 알람 수: ${finalStats.activeAlarms}`);
      console.log(`- 활성 슬롯 수: ${finalStats.activeSlots}`);
    }
  }, 100); // 100ms마다 업데이트 (실제 게임에서는 더 빠름)
}

// 메인 테스트 실행
function runAllTests(): void {
  // 이벤트 시스템 테스트
  runEventSystemTest();

  // 잠시 대기 후 알람 시스템 테스트
  setTimeout(() => {
    runAlarmSystemTest();
  }, 2000);
}

// 테스트 실행
runAllTests();

export { TestGameObject, runEventSystemTest, runAlarmSystemTest };
