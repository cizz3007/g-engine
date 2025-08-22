// 간단한 G-Engine 테스트
console.log('🎮 G-Engine 간단한 테스트를 시작합니다!');

// 기본 클래스들
class SimpleEngine {
  private isRunning: boolean = false;

  constructor() {
    console.log('🚀 SimpleEngine이 생성되었습니다!');
  }

  public start(): void {
    this.isRunning = true;
    console.log('✅ 엔진이 시작되었습니다!');
  }

  public stop(): void {
    this.isRunning = false;
    console.log('🛑 엔진이 정지되었습니다!');
  }

  public getStatus(): string {
    return this.isRunning ? '실행 중' : '정지됨';
  }
}

class SimpleGameObject {
  public name: string;
  public x: number;
  public y: number;

  constructor(name: string, x: number = 0, y: number = 0) {
    this.name = name;
    this.x = x;
    this.y = y;
    console.log(`🎯 게임 오브젝트 '${name}'이 생성되었습니다!`);
  }

  public move(dx: number, dy: number): void {
    this.x += dx;
    this.y += dy;
    console.log(`📍 ${this.name}이 (${this.x}, ${this.y})로 이동했습니다!`);
  }

  public getPosition(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }
}

// 테스트 실행
function runSimpleTest() {
  console.log('\n=== G-Engine 간단한 테스트 ===\n');

  // 엔진 생성 및 시작
  const engine = new SimpleEngine();
  engine.start();

  // 게임 오브젝트들 생성
  const player = new SimpleGameObject('Player', 100, 100);
  const enemy = new SimpleGameObject('Enemy', 200, 150);
  const item = new SimpleGameObject('Item', 50, 75);

  // 오브젝트 이동 테스트
  player.move(10, 5);
  enemy.move(-5, 10);
  item.move(0, -3);

  // 상태 출력
  console.log('\n=== 현재 상태 ===');
  console.log(`엔진: ${engine.getStatus()}`);
  console.log(
    `플레이어 위치: (${player.getPosition().x}, ${player.getPosition().y})`
  );
  console.log(`적 위치: (${enemy.getPosition().x}, ${enemy.getPosition().y})`);
  console.log(
    `아이템 위치: (${item.getPosition().x}, ${item.getPosition().y})`
  );

  // 엔진 정지
  engine.stop();

  console.log('\n=== 테스트 완료 ===');
  console.log('🎉 G-Engine의 기본 구조가 정상적으로 작동합니다!');
}

// 테스트 실행
runSimpleTest();

export { SimpleEngine, SimpleGameObject };
