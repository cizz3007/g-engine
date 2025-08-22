/**
 * 디버깅 시스템 테스트 예제
 * 다양한 디버깅 기능들을 테스트해볼 수 있습니다.
 */
import dotenv from 'dotenv';

// 환경변수 로드 (가장 먼저 실행)
dotenv.config();

import { debugManager } from '../core/DebugManager.js';
import { Engine } from '../core/Engine.js';
import { errorTracker } from '../core/ErrorTracker.js';
import { logger } from '../core/Logger.js';

export function runDebugTest(): void {
  console.log('🔧 디버깅 시스템 테스트를 시작합니다...\n');

  try {
    // 1. 디버깅 시스템 초기화
    logger.info('debug-test', '디버깅 시스템 초기화 시작');
    debugManager.initialize();
    logger.info('debug-test', '디버깅 시스템 초기화 완료');

    // 2. 로그 레벨 테스트
    logger.debug('debug-test', '디버그 레벨 로그 테스트');
    logger.trace('debug-test', '트레이스 레벨 로그 테스트');
    logger.info('debug-test', '정보 레벨 로그 테스트');
    logger.warn('debug-test', '경고 레벨 로그 테스트');

    // 3. 에러 추적 테스트
    try {
      // 의도적으로 에러 발생
      throw new Error('테스트용 에러입니다');
    } catch (error) {
      errorTracker.trackError(
        'debug-test',
        'runDebugTest',
        error as Error,
        ['test-param'],
        'DebugTest'
      );
    }

    // 4. 엔진 초기화 및 디버깅
    const engine = Engine.getInstance();

    // 디버깅 설정 적용
    engine.setDebugConfig({
      level: 'detailed',
      features: {
        logging: true,
        errorTracking: true,
        performanceMonitoring: true,
        stackTraces: true,
      },
    });

    // 5. 성능 모니터링 테스트
    engine.start();

    // 잠시 실행 후 정지
    setTimeout(() => {
      try {
        // 디버그 정보 수집
        const debugStats = engine.getDebugStats();
        const errorAnalysis = errorTracker.getErrorAnalysis();

        // 결과 출력
        console.log('\n📊 디버그 통계:');
        console.log(JSON.stringify(debugStats, null, 2));

        console.log('\n🔍 에러 분석:');
        console.log(JSON.stringify(errorAnalysis, null, 2));

        console.log('\n📋 로그 통계:');
        const logStats = logger.getStats();
        console.log(JSON.stringify(logStats, null, 2));

        // 엔진 정지
        engine.stop();

        // 최종 리포트 생성
        engine.createDebugReport();
        console.log('\n📄 최종 디버그 리포트 생성 완료');
      } catch (error) {
        logger.error(
          'debug-test',
          '테스트 실행 중 오류 발생',
          {},
          error as Error
        );
        errorTracker.trackError(
          'debug-test',
          'debugTestTimeout',
          error as Error,
          [],
          'DebugTest'
        );
      }
    }, 3000);
  } catch (error) {
    logger.error('debug-test', '디버깅 테스트 초기화 실패', {}, error as Error);
    errorTracker.trackError(
      'debug-test',
      'runDebugTest',
      error as Error,
      [],
      'DebugTest'
    );
  }
}

// 개발 모드에서 자동 실행
if (process.env['NODE_ENV'] === 'development') {
  runDebugTest();
}

// export { runDebugTest };
