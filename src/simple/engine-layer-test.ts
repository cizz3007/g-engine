import { Engine } from '../core/Engine';
import { Layer, LayerType } from '../core/LayerSystem';
import { GameObject } from '../core/GameObject';

/**
 * 간단한 테스트용 게임 오브젝트
 */
class TestGameObject extends GameObject {
  private color: string;
  private width: number;
  private height: number;
  private moveSpeed: number = 2;

  constructor(name: string, color: string, width: number, height: number) {
    super(name);
    this.color = color;
    this.width = width;
    this.height = height;

    // 초기 위치 설정
    this.transform.setPosition(Math.random() * 800, Math.random() * 600);
  }

  public override update(deltaTime: number): void {
    super.update(deltaTime);

    // 간단한 움직임
    this.transform.translateX(this.moveSpeed * deltaTime);
    if (this.transform.position.x > 800) {
      this.transform.setPositionX(0);
    }
  }

  public override render(context: any): void {
    if (!this.isVisible) return;

    const pos = this.transform.getWorldPosition();
    const scale = this.transform.getWorldScale();

    context.fillStyle = this.color;
    context.fillRect(pos.x, pos.y, this.width * scale.x, this.height * scale.y);
  }
}

/**
 * 게임 엔진과 레이어 시스템 통합 테스트
 */
function runEngineLayerTest(): void {
  console.log('🚀 게임 엔진과 레이어 시스템 통합 테스트를 시작합니다...\n');

  // 게임 엔진 초기화
  const engine = Engine.getInstance();
  console.log('✅ 게임 엔진 인스턴스 가져오기 완료');

  // 레이어 시스템 가져오기
  const layerSystem = engine.getLayerSystem();
  console.log('✅ 레이어 시스템 연결 완료\n');

  // 커스텀 레이어 생성
  console.log('🔧 커스텀 레이어 생성:');

  // 플레이어 레이어
  const playerLayer = new Layer(
    'player_layer',
    'Player Layer',
    LayerType.INSTANCE,
    200
  );
  layerSystem.addLayer(playerLayer);

  // 적 레이어
  const enemyLayer = new Layer(
    'enemy_layer',
    'Enemy Layer',
    LayerType.INSTANCE,
    150
  );
  layerSystem.addLayer(enemyLayer);

  // 파티클 레이어
  const particleLayer = new Layer(
    'particle_layer',
    'Particle Layer',
    LayerType.OBJECT,
    -100
  );
  layerSystem.addLayer(particleLayer);

  // UI 레이어
  const uiLayer = new Layer('ui_layer', 'UI Layer', LayerType.UI, 1500);
  layerSystem.addLayer(uiLayer);

  console.log('  - Player Layer: 우선순위 200');
  console.log('  - Enemy Layer: 우선순위 150');
  console.log('  - Particle Layer: 우선순위 -100');
  console.log('  - UI Layer: 우선순위 1500');
  console.log('');

  // 게임 오브젝트 생성 및 레이어에 추가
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
  uiLayer.addGameObject(uiElement1);
  uiLayer.addGameObject(uiElement2);

  console.log('  - Player Layer: 2개 오브젝트');
  console.log('  - Enemy Layer: 3개 오브젝트');
  console.log('  - Particle Layer: 3개 오브젝트');
  console.log('  - UI Layer: 2개 오브젝트');
  console.log('');

  // 레이어 상태 확인
  console.log('📊 레이어 상태 확인:');
  const allLayers = layerSystem.getAllLayers();
  for (const layer of allLayers) {
    const state = layer.getState();
    console.log(
      `  - ${layer.name}: ${state.gameObjects.size}개 오브젝트, 우선순위 ${state.priority}`
    );
  }
  console.log('');

  // 게임 루프 시뮬레이션
  console.log('🎯 게임 루프 시뮬레이션 (5 프레임):');

  for (let frame = 1; frame <= 5; frame++) {
    const deltaTime = 1 / 60; // 60 FPS 가정

    // 레이어 시스템 업데이트
    layerSystem.update(deltaTime);

    // 레이어별 오브젝트 상태 출력
    console.log(`  프레임 ${frame}:`);
    for (const layer of [playerLayer, enemyLayer, particleLayer, uiLayer]) {
      const gameObjects = layer.gameObjects;
      if (gameObjects.size > 0) {
        const firstObj = Array.from(gameObjects)[0];
        if (firstObj) {
          const pos = firstObj.transform.getWorldPosition();
          console.log(
            `    ${layer.name}: 첫 번째 오브젝트 위치 (${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`
          );
        }
      }
    }
  }
  console.log('');

  // 성능 측정
  console.log('⏱️ 성능 측정:');
  const startTime = performance.now();

  // 100 프레임 시뮬레이션
  for (let i = 0; i < 100; i++) {
    layerSystem.update(1 / 60);
  }

  const endTime = performance.now();
  const totalTime = endTime - startTime;
  const avgFrameTime = totalTime / 100;

  console.log(`  - 100 프레임 총 시간: ${totalTime.toFixed(2)}ms`);
  console.log(`  - 평균 프레임 시간: ${avgFrameTime.toFixed(2)}ms`);
  console.log(`  - 예상 FPS: ${(1000 / avgFrameTime).toFixed(1)}`);
  console.log('');

  // 최종 상태 확인
  console.log('📋 최종 상태:');
  const stats = layerSystem.getStats();
  console.log(`  - 총 레이어 수: ${stats.totalLayers}`);
  console.log(`  - 총 게임 오브젝트 수: ${stats.totalGameObjects}`);
  console.log(`  - 메모리 사용량: ${stats.memoryUsage} bytes`);
  console.log('');

  console.log('✅ 게임 엔진과 레이어 시스템 통합 테스트가 완료되었습니다!');
  console.log('🎮 이제 실제 게임에서 레이어 시스템을 사용할 수 있습니다.');
}

/**
 * 메인 실행 함수
 */
if (require.main === module) {
  runEngineLayerTest();
}

export { runEngineLayerTest };
