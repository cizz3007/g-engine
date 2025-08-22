import {
  EventManager,
  EventType,
  IEvent,
  IEventListener,
} from '../core/EventManager';
import { InputManager, KeyCode, MouseButton } from '../input/InputManager';
import { Vector2 } from '../math/Vector2';
import { CollisionManager } from '../physics/CollisionManager';
import { CollisionShape, AABB, Circle } from '../physics/CollisionShape';
import { SpatialHashGrid } from '../physics/SpatialHashGrid';

/**
 * 테스트용 게임 객체
 */
class TestGameObject implements IEventListener {
  public name: string;
  public collisionShape: CollisionShape;
  public velocity: Vector2 = new Vector2();

  constructor(name: string, shape: CollisionShape) {
    this.name = name;
    this.collisionShape = shape;

    // 이벤트 리스너 등록
    EventManager.getInstance().addEventListener(EventType.COLLISION, this);
    EventManager.getInstance().addEventListener(EventType.KEY_PRESSED, this);
    EventManager.getInstance().addEventListener(EventType.MOUSE_PRESSED, this);
  }

  onEvent(event: IEvent): void {
    if (
      event.type === EventType.COLLISION &&
      event.target === this.collisionShape
    ) {
      const collisionData = event.data as any;
      console.log(`💥 ${this.name}이(가) 충돌했습니다!`);
      console.log(
        `   충돌 깊이: ${collisionData.collisionInfo.penetrationDepth.toFixed(2)}`
      );
    } else if (event.type === EventType.KEY_PRESSED) {
      const keyData = event.data as any;
      console.log(
        `⌨️  ${this.name}이(가) 키 입력을 받았습니다: ${keyData.keyCode}`
      );
    } else if (event.type === EventType.MOUSE_PRESSED) {
      const mouseData = event.data as any;
      console.log(
        `🖱️  ${this.name}이(가) 마우스 입력을 받았습니다: 버튼 ${mouseData.button}, 위치 (${mouseData.position.x.toFixed(1)}, ${mouseData.position.y.toFixed(1)})`
      );
    }
  }

  update(): void {
    // 속도에 따라 위치 업데이트
    this.collisionShape.updatePosition(
      Vector2.add(this.collisionShape.position, this.velocity)
    );
  }
}

/**
 * 충돌 감지 시스템 테스트
 */
function testCollisionSystem(): void {
  console.log('🔧 충돌 감지 시스템 테스트 시작...\n');

  // 1. 기본 충돌 형태 테스트
  console.log('📦 1. 기본 충돌 형태 테스트');

  const box1 = new AABB(new Vector2(0, 0), 10, 10);
  const box2 = new AABB(new Vector2(5, 0), 10, 10);
  const circle1 = new Circle(new Vector2(15, 0), 5);
  const circle2 = new Circle(new Vector2(18, 0), 5);

  console.log(`   박스1과 박스2 충돌: ${box1.intersects(box2) ? '✅' : '❌'}`);
  console.log(
    `   원1과 원2 충돌: ${circle1.intersects(circle2) ? '✅' : '❌'}`
  );
  console.log(
    `   박스1과 원1 충돌: ${box1.intersects(circle1) ? '❌' : '✅'} (충돌하지 않아야 함)`
  );

  // 2. 상세 충돌 정보 테스트
  console.log('\n📊 2. 상세 충돌 정보 테스트');

  const collisionInfo = box1.getCollisionInfo(box2);
  if (collisionInfo.hasCollision) {
    console.log(`   충돌 깊이: ${collisionInfo.penetrationDepth.toFixed(2)}`);
    console.log(
      `   충돌 법선: (${collisionInfo.normal.x.toFixed(2)}, ${collisionInfo.normal.y.toFixed(2)})`
    );
    console.log(
      `   접촉점: (${collisionInfo.contactPoint.x.toFixed(2)}, ${collisionInfo.contactPoint.y.toFixed(2)})`
    );
  }

  // 3. 공간 해시 그리드 테스트
  console.log('\n🗂️  3. 공간 해시 그리드 테스트');

  const spatialGrid = new SpatialHashGrid(32);

  // 여러 객체 추가
  const testShapes: CollisionShape[] = [
    new AABB(new Vector2(10, 10), 5, 5),
    new AABB(new Vector2(50, 50), 8, 8),
    new Circle(new Vector2(100, 100), 10),
    new Circle(new Vector2(15, 15), 3),
  ];

  for (const shape of testShapes) {
    spatialGrid.add(shape);
  }

  // 쿼리 테스트
  const queryBounds = new AABB(new Vector2(12, 12), 20, 20);
  const nearbyShapes = spatialGrid.query(queryBounds);

  console.log(`   그리드에 추가된 객체 수: ${testShapes.length}`);
  console.log(`   쿼리 영역 근처 객체 수: ${nearbyShapes.length}`);
  console.log(`   그리드 통계:`, spatialGrid.getStats());

  // 4. 충돌 관리자 테스트
  console.log('\n⚡ 4. 충돌 관리자 테스트');

  const collisionManager = CollisionManager.getInstance();

  // 테스트 객체들 생성
  const player = new TestGameObject(
    '플레이어',
    new AABB(new Vector2(0, 0), 16, 16)
  );
  const enemy = new TestGameObject('적', new Circle(new Vector2(10, 0), 8));
  const wall = new TestGameObject('벽', new AABB(new Vector2(50, 0), 10, 100));

  // 충돌 관리자에 추가
  collisionManager.addShape(player.collisionShape);
  collisionManager.addShape(enemy.collisionShape);
  collisionManager.addShape(wall.collisionShape);

  // 몇 프레임 동안 업데이트
  console.log('   충돌 시뮬레이션 시작...');
  for (let frame = 0; frame < 5; frame++) {
    // 플레이어를 오른쪽으로 이동
    player.collisionShape.updatePosition(new Vector2(frame * 3, 0));
    collisionManager.updateShape(player.collisionShape);

    // 충돌 검사 수행
    collisionManager.update();

    console.log(
      `   프레임 ${frame + 1}: 플레이어 위치 (${player.collisionShape.position.x}, ${player.collisionShape.position.y})`
    );
  }

  const stats = collisionManager.getStats();
  console.log(`   충돌 관리자 통계:`, {
    totalShapes: stats.totalShapes,
    actualCollisions: stats.actualCollisions,
    averageUpdateTime: stats.averageUpdateTime.toFixed(3) + 'ms',
  });

  console.log('\n✅ 충돌 감지 시스템 테스트 완료!\n');
}

/**
 * 입력 시스템 테스트
 */
function testInputSystem(): void {
  console.log('🎮 입력 시스템 테스트 시작...\n');

  const inputManager = InputManager.getInstance();

  // 1. 기본 입력 상태 테스트
  console.log('⌨️  1. 기본 키보드 상태 테스트');
  console.log(
    `   W키 상태: ${inputManager.isKeyDown(KeyCode.W) ? 'DOWN' : 'UP'}`
  );
  console.log(
    `   A키 상태: ${inputManager.isKeyDown(KeyCode.A) ? 'DOWN' : 'UP'}`
  );
  console.log(
    `   S키 상태: ${inputManager.isKeyDown(KeyCode.S) ? 'DOWN' : 'UP'}`
  );
  console.log(
    `   D키 상태: ${inputManager.isKeyDown(KeyCode.D) ? 'DOWN' : 'UP'}`
  );

  console.log('\n🖱️  2. 마우스 상태 테스트');
  const mousePos = inputManager.getMousePosition();
  const mouseDelta = inputManager.getMouseDelta();
  console.log(
    `   마우스 위치: (${mousePos.x.toFixed(1)}, ${mousePos.y.toFixed(1)})`
  );
  console.log(
    `   마우스 델타: (${mouseDelta.x.toFixed(1)}, ${mouseDelta.y.toFixed(1)})`
  );
  console.log(
    `   좌클릭 상태: ${inputManager.isMouseButtonDown(MouseButton.LEFT) ? 'DOWN' : 'UP'}`
  );
  console.log(
    `   우클릭 상태: ${inputManager.isMouseButtonDown(MouseButton.RIGHT) ? 'DOWN' : 'UP'}`
  );

  // 2. 입력 컨텍스트 및 바인딩 테스트
  console.log('\n🎯 3. 입력 바인딩 테스트');

  // 게임 컨텍스트 생성
  inputManager.createInputContext('game', 1);

  // 액션 바인딩 추가
  inputManager.addInputBinding('game', 'move_up', {
    keys: [KeyCode.W, KeyCode.ARROW_UP],
    description: '위로 이동',
  });

  inputManager.addInputBinding('game', 'move_down', {
    keys: [KeyCode.S, KeyCode.ARROW_DOWN],
    description: '아래로 이동',
  });

  inputManager.addInputBinding('game', 'move_left', {
    keys: [KeyCode.A, KeyCode.ARROW_LEFT],
    description: '왼쪽으로 이동',
  });

  inputManager.addInputBinding('game', 'move_right', {
    keys: [KeyCode.D, KeyCode.ARROW_RIGHT],
    description: '오른쪽으로 이동',
  });

  inputManager.addInputBinding('game', 'attack', {
    keys: [KeyCode.SPACE],
    mouseButtons: [MouseButton.LEFT],
    description: '공격',
  });

  inputManager.addInputBinding('game', 'interact', {
    keys: [KeyCode.E],
    mouseButtons: [MouseButton.RIGHT],
    description: '상호작용',
  });

  // 컨텍스트 활성화
  inputManager.setActiveContext('game');

  console.log('   게임 컨텍스트 생성 및 바인딩 설정 완료');
  console.log(
    `   move_up 액션: ${inputManager.isActionDown('move_up') ? 'ACTIVE' : 'INACTIVE'}`
  );
  console.log(
    `   move_down 액션: ${inputManager.isActionDown('move_down') ? 'ACTIVE' : 'INACTIVE'}`
  );
  console.log(
    `   move_left 액션: ${inputManager.isActionDown('move_left') ? 'ACTIVE' : 'INACTIVE'}`
  );
  console.log(
    `   move_right 액션: ${inputManager.isActionDown('move_right') ? 'ACTIVE' : 'INACTIVE'}`
  );
  console.log(
    `   attack 액션: ${inputManager.isActionDown('attack') ? 'ACTIVE' : 'INACTIVE'}`
  );
  console.log(
    `   interact 액션: ${inputManager.isActionDown('interact') ? 'ACTIVE' : 'INACTIVE'}`
  );

  // 3. 터치 상태 테스트 (시뮬레이션)
  console.log('\n👆 4. 터치 상태 테스트');
  console.log(`   활성 터치 수: ${inputManager.getTouchCount()}`);
  const allTouches = inputManager.getAllTouches();
  for (let i = 0; i < allTouches.length; i++) {
    const touch = allTouches[i];
    if (touch) {
      console.log(
        `   터치 ${touch.id}: (${touch.position.x.toFixed(1)}, ${touch.position.y.toFixed(1)})`
      );
    }
  }

  // 4. 게임패드 상태 테스트
  console.log('\n🎮 5. 게임패드 상태 테스트');
  const connectedGamepads = inputManager.getConnectedGamepads();
  console.log(`   연결된 게임패드 수: ${connectedGamepads.length}`);
  for (const gamepad of connectedGamepads) {
    console.log(`   게임패드: ${gamepad.id} (인덱스: ${gamepad.index})`);
  }

  // 5. 성능 통계
  console.log('\n📊 6. 입력 시스템 성능 통계');
  const stats = inputManager.getStats();
  console.log(`   키보드 이벤트: ${stats.keyboardEvents}`);
  console.log(`   마우스 이벤트: ${stats.mouseEvents}`);
  console.log(`   터치 이벤트: ${stats.touchEvents}`);
  console.log(`   게임패드 폴링: ${stats.gamepadPolls}`);
  console.log(`   평균 업데이트 시간: ${stats.averageUpdateTime.toFixed(3)}ms`);
  console.log(`   활성 컨텍스트 수: ${stats.activeContexts}`);
  console.log(`   총 액션 수: ${stats.totalActions}`);

  console.log('\n✅ 입력 시스템 테스트 완료!\n');
}

/**
 * 통합 시뮬레이션 테스트
 */
function testIntegratedSimulation(): void {
  console.log('🚀 통합 시뮬레이션 테스트 시작...\n');

  const collisionManager = CollisionManager.getInstance();
  const inputManager = InputManager.getInstance();

  // 게임 객체들 생성
  const player = new TestGameObject(
    '플레이어',
    new AABB(new Vector2(50, 50), 20, 20)
  );
  const enemies: TestGameObject[] = [
    new TestGameObject('적1', new Circle(new Vector2(100, 50), 10)),
    new TestGameObject('적2', new Circle(new Vector2(150, 50), 10)),
    new TestGameObject('적3', new Circle(new Vector2(200, 50), 10)),
  ];

  // 충돌 관리자에 추가
  collisionManager.addShape(player.collisionShape);
  for (const enemy of enemies) {
    collisionManager.addShape(enemy.collisionShape);
  }

  console.log('🎯 시뮬레이션 시나리오:');
  console.log('   - 플레이어가 오른쪽으로 이동하면서 적들과 충돌');
  console.log('   - 각 프레임마다 입력 상태 확인');
  console.log('   - 충돌 및 입력 이벤트 처리\n');

  // 시뮬레이션 실행
  for (let frame = 0; frame < 10; frame++) {
    console.log(`📍 프레임 ${frame + 1}:`);

    // 플레이어 이동 (오른쪽으로)
    const newPos = new Vector2(50 + frame * 15, 50);
    player.collisionShape.updatePosition(newPos);
    collisionManager.updateShape(player.collisionShape);

    // 적들 약간 이동 (랜덤)
    for (let i = 0; i < enemies.length; i++) {
      const enemy = enemies[i];
      if (enemy) {
        const randomOffset = new Vector2(
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 2
        );
        const enemyNewPos = Vector2.add(
          enemy.collisionShape.position,
          randomOffset
        );
        enemy.collisionShape.updatePosition(enemyNewPos);
        collisionManager.updateShape(enemy.collisionShape);
      }
    }

    // 입력 및 충돌 업데이트
    inputManager.update();
    collisionManager.update();

    // 상태 출력
    console.log(
      `   플레이어 위치: (${player.collisionShape.position.x.toFixed(1)}, ${player.collisionShape.position.y.toFixed(1)})`
    );

    // 간단한 지연 (실제 게임 루프 시뮬레이션)
    // 실제로는 requestAnimationFrame이나 setInterval 사용

    if (frame % 3 === 0) {
      console.log('   📈 중간 통계:');
      const collisionStats = collisionManager.getStats();
      const inputStats = inputManager.getStats();
      console.log(`     충돌 검사: ${collisionStats.actualCollisions}회`);
      console.log(
        `     평균 충돌 업데이트: ${collisionStats.averageUpdateTime.toFixed(3)}ms`
      );
      console.log(
        `     평균 입력 업데이트: ${inputStats.averageUpdateTime.toFixed(3)}ms`
      );
    }

    console.log('');
  }

  // 최종 통계
  console.log('📊 최종 시뮬레이션 통계:');
  const finalCollisionStats = collisionManager.getStats();
  const finalInputStats = inputManager.getStats();

  console.log('   충돌 시스템:');
  console.log(`     총 형태 수: ${finalCollisionStats.totalShapes}`);
  console.log(`     총 충돌 수: ${finalCollisionStats.actualCollisions}`);
  console.log(`     광역 검사: ${finalCollisionStats.broadPhaseChecks}회`);
  console.log(`     정밀 검사: ${finalCollisionStats.narrowPhaseChecks}회`);
  console.log(
    `     평균 업데이트 시간: ${finalCollisionStats.averageUpdateTime.toFixed(3)}ms`
  );

  console.log('   입력 시스템:');
  console.log(`     총 업데이트: ${finalInputStats.updateCount}회`);
  console.log(
    `     평균 업데이트 시간: ${finalInputStats.averageUpdateTime.toFixed(3)}ms`
  );
  console.log(`     활성 액션 수: ${finalInputStats.totalActions}`);

  console.log('\n✅ 통합 시뮬레이션 테스트 완료!\n');
}

/**
 * 메인 테스트 실행
 */
function main(): void {
  console.log('🎊 G-Engine 충돌 감지 & 입력 시스템 종합 테스트\n');
  console.log('='.repeat(60) + '\n');

  try {
    // 각 시스템 개별 테스트
    testCollisionSystem();
    testInputSystem();

    // 통합 시뮬레이션 테스트
    testIntegratedSimulation();

    console.log('🎉 모든 테스트가 성공적으로 완료되었습니다!');
    console.log(
      '💡 실제 브라우저 환경에서는 실시간 키보드/마우스 입력이 감지됩니다.'
    );
  } catch (error) {
    console.error('❌ 테스트 중 오류 발생:', error);
    process.exit(1);
  }
}

// 테스트 실행
main();
