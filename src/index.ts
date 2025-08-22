// G-Engine 메인 엔트리 포인트
import { Engine } from './core/Engine';
export { Engine } from './core/Engine';
export { GameObject } from './core/GameObject';
export { Component } from './core/Component';
export { Transform } from './core/Transform';
export { Vector2 } from './math/Vector2';
export { GameLoop } from './core/GameLoop';
export { PerformanceMonitor } from './core/PerformanceMonitor';

// 간단한 사용 예제
export function createSimpleGame() {
  console.log('🎮 G-Engine 간단한 게임 예제를 시작합니다!');

  // 엔진 인스턴스 가져오기
  const engine = Engine.getInstance();

  // 성능 모니터링 시작
  engine.start();

  // 5초 후 성능 통계 출력
  setTimeout(() => {
    const stats = engine.getPerformanceStats();
    console.log('📊 성능 통계:', stats);

    // 최적화 제안 출력
    const suggestions = engine
      .getPerformanceMonitor()
      .getOptimizationSuggestions();
    if (suggestions.length > 0) {
      console.log('💡 최적화 제안:');
      suggestions.forEach((suggestion: string) =>
        console.log(`  - ${suggestion}`)
      );
    }

    // 엔진 정지
    engine.stop();
    console.log('🎯 게임 예제가 완료되었습니다!');
  }, 5000);

  return engine;
}

// 개발 모드에서 자동 실행
if (process.env['NODE_ENV'] === 'development') {
  console.log('🚀 G-Engine 개발 모드로 시작합니다...');
  createSimpleGame();
}
