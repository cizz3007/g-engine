import { LayerSystem, Layer, LayerType } from '../core/LayerSystem';
import { GameObject } from '../core/GameObject';
import { EventManager, EventType, IEventListener } from '../core/EventManager';
import { Vector2 } from '../math/Vector2';

/**
 * 테스트용 게임 오브젝트 클래스
 */
class TestGameObject extends GameObject implements IEventListener {
  private color: string;
  private size: number;
  private moveSpeed: number;
  private direction: Vector2;

  constructor(
    name: string,
    color: string = '#ff0000',
    size: number = 20,
    moveSpeed: number = 50
  ) {
    super(name);
    this.color = color;
    this.size = size;
    this.moveSpeed = moveSpeed;
    this.direction = new Vector2(
      Math.random() - 0.5,
      Math.random() - 0.5
    ).normalized();

    // Transform 컴포넌트는 이미 GameObject에 존재
    this.transform.position = new Vector2(
      Math.random() * 400 + 50,
      Math.random() * 300 + 50
    );

    // 이벤트 리스너로 등록
    EventManager.getInstance().addEventListener(EventType.STEP, this);
    EventManager.getInstance().addEventListener(EventType.DRAW, this);
  }

  public override update(deltaTime: number): void {
    super.update(deltaTime);

    // 간단한 움직임
    const movement = this.direction
      .clone()
      .multiplyScalar(this.moveSpeed * deltaTime);
    this.transform.position.add(movement);

    // 화면 경계에서 방향 전환
    if (this.transform.position.x <= 0 || this.transform.position.x >= 450) {
      this.direction.x *= -1;
    }
    if (this.transform.position.y <= 0 || this.transform.position.y >= 350) {
      this.direction.y *= -1;
    }
  }

  public override render(context: any): void {
    context.save();
    context.translate(this.transform.position.x, this.transform.position.y);
    context.rotate(this.transform.rotation);
    context.scale(this.transform.scale.x, this.transform.scale.y);

    context.fillStyle = this.color;
    context.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);

    // 이름 표시
    context.fillStyle = '#000000';
    context.font = '12px Arial';
    context.textAlign = 'center';
    context.fillText(this.name, 0, -this.size / 2 - 5);

    context.restore();
  }

  public override onEvent(event: any): void {
    switch (event.type) {
      case EventType.STEP:
        // 스텝 이벤트는 update 메서드에서 처리
        break;
      case EventType.DRAW:
        // 드로우 이벤트는 render 메서드에서 처리
        break;
    }
  }
}

/**
 * 레이어 시스템 테스트 실행
 */
function runLayerSystemTest(): void {
  console.log('🎭 레이어 시스템 테스트를 시작합니다...\n');

  const layerSystem = LayerSystem.getInstance();

  // 1. 기본 레이어 확인
  console.log('📋 기본 레이어들:');
  const defaultLayers = layerSystem.getAllLayers();
  for (const layer of defaultLayers) {
    console.log(
      `  - ${layer.name} (${layer.type}): 우선순위 ${layer.priority}`
    );
  }
  console.log('');

  // 2. 커스텀 레이어 생성
  console.log('🔧 커스텀 레이어 생성:');

  // 플레이어 레이어 (높은 우선순위)
  const playerLayer = new Layer(
    'player_layer',
    'Player Layer',
    LayerType.INSTANCE,
    200
  );
  layerSystem.addLayer(playerLayer);

  // 적 레이어 (중간 우선순위)
  const enemyLayer = new Layer(
    'enemy_layer',
    'Enemy Layer',
    LayerType.INSTANCE,
    150
  );
  layerSystem.addLayer(enemyLayer);

  // 파티클 레이어 (낮은 우선순위)
  const particleLayer = new Layer(
    'particle_layer',
    'Particle Layer',
    LayerType.OBJECT,
    -100
  );
  layerSystem.addLayer(particleLayer);

  // UI 오버레이 레이어 (매우 높은 우선순위)
  const uiOverlayLayer = new Layer(
    'ui_overlay',
    'UI Overlay',
    LayerType.UI,
    1500
  );
  layerSystem.addLayer(uiOverlayLayer);

  console.log('  - Player Layer: 우선순위 200');
  console.log('  - Enemy Layer: 우선순위 150');
  console.log('  - Particle Layer: 우선순위 -100');
  console.log('  - UI Overlay: 우선순위 1500');
  console.log('');

  // 3. 게임 오브젝트 생성 및 레이어에 추가
  console.log('🎮 게임 오브젝트 생성:');

  // 플레이어 오브젝트들
  const player1 = new TestGameObject('Player1', '#00ff00', 30, 80);
  const player2 = new TestGameObject('Player2', '#00ffff', 25, 70);
  playerLayer.addGameObject(player1);
  playerLayer.addGameObject(player2);

  // 적 오브젝트들
  const enemy1 = new TestGameObject('Enemy1', '#ff0000', 25, 60);
  const enemy2 = new TestGameObject('Enemy2', '#ff6600', 20, 65);
  const enemy3 = new TestGameObject('Enemy3', '#cc0000', 22, 55);
  enemyLayer.addGameObject(enemy1);
  enemyLayer.addGameObject(enemy2);
  enemyLayer.addGameObject(enemy3);

  // 파티클 오브젝트들
  const particle1 = new TestGameObject('Particle1', '#ffff00', 8, 100);
  const particle2 = new TestGameObject('Particle2', '#ff00ff', 6, 120);
  const particle3 = new TestGameObject('Particle3', '#00ffff', 7, 90);
  particleLayer.addGameObject(particle1);
  particleLayer.addGameObject(particle2);
  particleLayer.addGameObject(particle3);

  // UI 오브젝트들
  const uiElement1 = new TestGameObject('UI1', '#ffffff', 40, 0);
  const uiElement2 = new TestGameObject('UI2', '#cccccc', 35, 0);
  uiOverlayLayer.addGameObject(uiElement1);
  uiOverlayLayer.addGameObject(uiElement2);

  console.log('  - Player Layer: 2개 오브젝트');
  console.log('  - Enemy Layer: 3개 오브젝트');
  console.log('  - Particle Layer: 3개 오브젝트');
  console.log('  - UI Overlay: 2개 오브젝트');
  console.log('');

  // 4. 레이어 계층 구조 테스트
  console.log('🏗️ 레이어 계층 구조 테스트:');

  // 플레이어 레이어에 하위 레이어 추가
  const playerSubLayer = new Layer(
    'player_sub',
    'Player Sub',
    LayerType.OBJECT,
    210
  );
  playerLayer.addChildLayer(playerSubLayer);

  // 적 레이어에 하위 레이어 추가
  const enemySubLayer = new Layer(
    'enemy_sub',
    'Enemy Sub',
    LayerType.OBJECT,
    160
  );
  enemyLayer.addChildLayer(enemySubLayer);

  // 하위 레이어에 오브젝트 추가
  const subPlayer = new TestGameObject('SubPlayer', '#88ff88', 15, 40);
  const subEnemy = new TestGameObject('SubEnemy', '#ff8888', 12, 45);
  playerSubLayer.addGameObject(subPlayer);
  enemySubLayer.addGameObject(subEnemy);

  console.log('  - Player Layer → Player Sub Layer');
  console.log('  - Enemy Layer → Enemy Sub Layer');
  console.log('');

  // 5. 레이어 속성 변경 테스트
  console.log('⚙️ 레이어 속성 변경 테스트:');

  // 파티클 레이어 투명도 조정
  particleLayer.opacity = 0.7;
  console.log('  - Particle Layer 투명도: 0.7');

  // UI 오버레이 레이어 비활성화
  uiOverlayLayer.isActive = false;
  console.log('  - UI Overlay 비활성화');

  // 플레이어 레이어 위치 이동
  playerLayer.position = new Vector2(10, 10);
  console.log('  - Player Layer 위치: (10, 10)');

  // 적 레이어 회전
  enemyLayer.rotation = 0.1;
  console.log('  - Enemy Layer 회전: 0.1 rad');
  console.log('');

  // 6. 레이어 통계 확인
  console.log('📊 레이어 시스템 통계:');
  const stats = layerSystem.getStats();
  console.log(`  - 총 레이어 수: ${stats.totalLayers}`);
  console.log(`  - 총 게임 오브젝트 수: ${stats.totalGameObjects}`);
  console.log(`  - 메모리 사용량: ${stats.memoryUsage} bytes`);
  console.log('  - 레이어 타입별 분포:');
  for (const [type, count] of Object.entries(stats.layerTypes)) {
    console.log(`    * ${type}: ${count}개`);
  }
  console.log('');

  // 7. 우선순위 순서 확인
  console.log('🔝 레이어 우선순위 순서:');
  const allLayers = layerSystem.getAllLayers();
  for (let i = 0; i < allLayers.length; i++) {
    const layer = allLayers[i];
    if (layer) {
      console.log(
        `  ${i + 1}. ${layer.name} (${layer.type}): 우선순위 ${layer.priority}`
      );
    }
  }
  console.log('');

  // 8. 타입별 레이어 조회 테스트
  console.log('🔍 타입별 레이어 조회:');
  const instanceLayers = layerSystem.getLayersByType(LayerType.INSTANCE);
  console.log(`  - INSTANCE 타입 레이어: ${instanceLayers.length}개`);
  for (const layer of instanceLayers) {
    console.log(`    * ${layer.name}: ${layer.gameObjects.size}개 오브젝트`);
  }

  const objectLayers = layerSystem.getLayersByType(LayerType.OBJECT);
  console.log(`  - OBJECT 타입 레이어: ${objectLayers.length}개`);
  for (const layer of objectLayers) {
    console.log(`    * ${layer.name}: ${layer.gameObjects.size}개 오브젝트`);
  }
  console.log('');

  // 9. 레이어 상태 확인
  console.log('📋 주요 레이어 상태:');
  const playerState = playerLayer.getState();
  console.log(`  - Player Layer 상태:`);
  console.log(`    * ID: ${playerState.id}`);
  console.log(`    * 이름: ${playerState.name}`);
  console.log(`    * 타입: ${playerState.type}`);
  console.log(`    * 우선순위: ${playerState.priority}`);
  console.log(`    * 가시성: ${playerState.isVisible}`);
  console.log(`    * 활성화: ${playerState.isActive}`);
  console.log(`    * 투명도: ${playerState.opacity}`);
  console.log(
    `    * 위치: (${playerState.position.x}, ${playerState.position.y})`
  );
  console.log(`    * 크기: (${playerState.scale.x}, ${playerState.scale.y})`);
  console.log(`    * 회전: ${playerState.rotation}`);
  console.log(`    * 게임 오브젝트: ${playerState.gameObjects.size}개`);
  console.log(`    * 자식 레이어: ${playerState.childLayers.size}개`);
  console.log(
    `    * 부모 레이어: ${playerState.parentLayer ? playerState.parentLayer.name : '없음'}`
  );

  console.log('\n✅ 레이어 시스템 테스트가 완료되었습니다!');
  console.log('🎯 다음 단계: 실제 게임 루프에서 레이어 시스템 동작 확인');
}

/**
 * 레이어 성능 테스트
 */
function runLayerPerformanceTest(): void {
  console.log('\n🚀 레이어 성능 테스트를 시작합니다...\n');

  const layerSystem = LayerSystem.getInstance();

  // 많은 수의 레이어와 오브젝트 생성
  const startTime = performance.now();

  // 100개의 레이어 생성
  for (let i = 0; i < 100; i++) {
    const layer = new Layer(
      `perf_layer_${i}`,
      `Performance Layer ${i}`,
      LayerType.OBJECT,
      i
    );
    layerSystem.addLayer(layer);

    // 각 레이어에 10개의 게임 오브젝트 추가
    for (let j = 0; j < 10; j++) {
      const obj = new TestGameObject(
        `PerfObj_${i}_${j}`,
        `#${Math.floor(Math.random() * 16777215).toString(16)}`,
        Math.random() * 20 + 5,
        Math.random() * 100 + 20
      );
      layer.addGameObject(obj);
    }
  }

  const endTime = performance.now();
  const creationTime = endTime - startTime;

  console.log(`⏱️  성능 테스트 결과:`);
  console.log(
    `  - 100개 레이어 + 1000개 오브젝트 생성 시간: ${creationTime.toFixed(2)}ms`
  );

  // 업데이트 성능 테스트
  const updateStartTime = performance.now();
  for (let i = 0; i < 100; i++) {
    layerSystem.update(1 / 60); // 60 FPS 시뮬레이션
  }
  const updateEndTime = performance.now();
  const updateTime = updateEndTime - updateStartTime;

  console.log(`  - 100 프레임 업데이트 시간: ${updateTime.toFixed(2)}ms`);
  console.log(
    `  - 평균 프레임당 업데이트 시간: ${(updateTime / 100).toFixed(3)}ms`
  );

  // 최종 통계
  const finalStats = layerSystem.getStats();
  console.log(`  - 최종 레이어 수: ${finalStats.totalLayers}`);
  console.log(`  - 최종 오브젝트 수: ${finalStats.totalGameObjects}`);
  console.log(
    `  - 예상 메모리 사용량: ${(finalStats.memoryUsage / 1024).toFixed(2)}KB`
  );

  console.log('\n✅ 레이어 성능 테스트가 완료되었습니다!');
}

// 테스트 실행
if (require.main === module) {
  try {
    runLayerSystemTest();
    runLayerPerformanceTest();
  } catch (error) {
    console.error('❌ 레이어 시스템 테스트 중 오류 발생:', error);
  }
}
