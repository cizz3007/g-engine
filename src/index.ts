// G-Engine 메인 엔트리 포인트
import dotenv from 'dotenv';

// 환경변수 로드 (가장 먼저 실행)
dotenv.config();

import { debugManager } from './core/DebugManager.js';
import { Engine } from './core/Engine.js';
import { errorTracker } from './core/ErrorTracker.js';
import { logger } from './core/Logger.js';

export { Component } from './core/Component.js';
export { Engine } from './core/Engine.js';
export { GameLoop } from './core/GameLoop.js';
export { GameObject } from './core/GameObject.js';
export { PerformanceMonitor } from './core/PerformanceMonitor.js';
export { Transform } from './core/Transform.js';
export { Vector2 } from './math/Vector2.js';
export { Camera } from './core/Camera.js';
export { CameraManager } from './core/CameraManager.js';

// 스프라이트 시스템 내보내기
export { Sprite } from './core/Sprite.js';
export { SpriteManager } from './core/SpriteManager.js';
export type { SpriteImage, Animation, AnimationFrame } from './core/Sprite.js';
export type { SpriteResource, SpriteSheet } from './core/SpriteManager.js';

// 디버깅 시스템 내보내기
export { DebugManager, debugManager } from './core/DebugManager.js';
export { ErrorTracker, errorTracker } from './core/ErrorTracker.js';
export { LogLevel, Logger, logger } from './core/Logger.js';

// 간단한 사용 예제
export function createSimpleGame() {
  logger.info('game', 'G-Engine 간단한 게임 예제를 시작합니다!');

  try {
    // 엔진 인스턴스 가져오기
    const engine = Engine.getInstance();

    // 디버깅 설정
    engine.setDebugConfig({
      level: 'detailed',
      features: {
        logging: true,
        errorTracking: true,
        performanceMonitoring: true,
        stackTraces: true,
      },
    });

    // 성능 모니터링 시작
    engine.start();

    // 5초 후 디버그 정보 출력
    setTimeout(() => {
      try {
        // 성능 통계
        const stats = engine.getPerformanceStats();
        logger.info('game', '📊 성능 통계', stats);

        // 디버그 정보
        const debugInfo = engine.getDebugInfo();
        logger.debug('game', '🔧 디버그 정보', debugInfo);

        // 에러 분석
        const errorAnalysis = errorTracker.getErrorAnalysis();
        if (errorAnalysis.length > 0) {
          logger.warn('game', '⚠️ 에러 분석 결과', errorAnalysis);
        }

        // 최적화 제안
        const suggestions = engine
          .getPerformanceMonitor()
          .getOptimizationSuggestions();
        if (suggestions.length > 0) {
          logger.info('game', '💡 최적화 제안', suggestions);
        }

        // 엔진 정지
        engine.stop();
        logger.info('game', '🎯 게임 예제가 완료되었습니다!');

        // 최종 디버그 리포트 생성
        const report = engine.createDebugReport();
        logger.debug('game', '📋 최종 디버그 리포트', report);
      } catch (error) {
        logger.error('game', '게임 예제 실행 중 오류 발생', {}, error as Error);
        errorTracker.trackError(
          'game',
          'createSimpleGame',
          error as Error,
          [],
          'SimpleGame'
        );
      }
    }, 5000);

    return engine;
  } catch (error) {
    logger.error('game', '게임 예제 초기화 실패', {}, error as Error);
    errorTracker.trackError(
      'game',
      'createSimpleGame',
      error as Error,
      [],
      'SimpleGame'
    );
    throw error;
  }
}

// 개발 모드에서 자동 실행
if (process.env['NODE_ENV'] === 'development') {
  logger.info('development', '🚀 G-Engine 개발 모드로 시작합니다...');

  // 디버깅 시스템 초기화
  debugManager.initialize();

  try {
    createSimpleGame();
  } catch (error) {
    logger.error('development', '개발 모드 실행 실패', {}, error as Error);
    errorTracker.trackError(
      'development',
      'autoStart',
      error as Error,
      [],
      'Development'
    );
  }
}
