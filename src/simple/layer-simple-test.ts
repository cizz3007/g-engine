import { LayerSystem, Layer, LayerType } from '../core/LayerSystem';

/**
 * 간단한 레이어 시스템 테스트
 */
function runSimpleLayerTest(): void {
  console.log('🎭 간단한 레이어 시스템 테스트를 시작합니다...\n');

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

  // 3. 레이어 계층 구조 테스트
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

  console.log('  - Player Layer → Player Sub Layer');
  console.log('  - Enemy Layer → Enemy Sub Layer');
  console.log('');

  // 4. 레이어 속성 변경 테스트
  console.log('⚙️ 레이어 속성 변경 테스트:');

  // 파티클 레이어 투명도 조정
  particleLayer.opacity = 0.7;
  console.log('  - Particle Layer 투명도: 0.7');

  // UI 오버레이 레이어 비활성화
  uiOverlayLayer.isActive = false;
  console.log('  - UI Overlay 비활성화');

  // 플레이어 레이어 위치 이동 (Vector2 객체 사용)
  playerLayer.position = new (require('../math/Vector2').Vector2)(10, 10);
  console.log('  - Player Layer 위치: (10, 10)');

  // 적 레이어 회전
  enemyLayer.rotation = 0.1;
  console.log('  - Enemy Layer 회전: 0.1 rad');
  console.log('');

  // 5. 레이어 통계 확인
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

  // 6. 우선순위 순서 확인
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

  // 7. 타입별 레이어 조회 테스트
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

  // 8. 레이어 상태 확인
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

  console.log('\n✅ 간단한 레이어 시스템 테스트가 완료되었습니다!');
}

/**
 * 레이어 성능 테스트
 */
function runLayerPerformanceTest(): void {
  console.log('\n🚀 레이어 성능 테스트를 시작합니다...\n');

  const layerSystem = LayerSystem.getInstance();

  // 많은 수의 레이어 생성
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
  }

  const endTime = performance.now();
  const creationTime = endTime - startTime;

  console.log(`⏱️  성능 테스트 결과:`);
  console.log(`  - 100개 레이어 생성 시간: ${creationTime.toFixed(2)}ms`);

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
    runSimpleLayerTest();
    runLayerPerformanceTest();
  } catch (error) {
    console.error('❌ 레이어 시스템 테스트 중 오류 발생:', error);
  }
}
