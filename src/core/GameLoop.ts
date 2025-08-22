/**
 * 고성능 게임 루프 구현
 * GameMaker의 기본 루프 시스템을 참고하여 설계
 * CPU 사용률을 최소화하면서 안정적인 프레임레이트 유지
 */
export class GameLoop {
  private updateCallback: (deltaTime: number) => void;
  private renderCallback: () => void;

  private isRunning: boolean = false;
  private isPaused: boolean = false;
  private animationFrameId: number | null = null;

  // 시간 관리
  private targetFPS: number = 60;
  private targetFrameTime: number = 1000 / 60;
  private lastTime: number = 0;
  private accumulator: number = 0;

  // 성능 최적화
  private maxDeltaTime: number = 1000 / 30; // 최대 30 FPS
  private frameSkipThreshold: number = 3; // 프레임 스킵 임계값

  // 통계
  private frameCount: number = 0;
  private lastFPSUpdate: number = 0;
  private currentFPS: number = 0;

  constructor(
    updateCallback: (deltaTime: number) => void,
    renderCallback: () => void
  ) {
    this.updateCallback = updateCallback;
    this.renderCallback = renderCallback;
  }

  /**
   * 게임 루프 시작
   */
  public start(targetFPS: number = 60): void {
    if (this.isRunning) {
      console.warn('GameLoop is already running');
      return;
    }

    this.targetFPS = targetFPS;
    this.targetFrameTime = 1000 / targetFPS;
    this.isRunning = true;
    this.isPaused = false;
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.frameCount = 0;

    console.log(`🎮 GameLoop started at ${targetFPS} FPS`);
    this.loop();
  }

  /**
   * 게임 루프 정지
   */
  public stop(): void {
    if (!this.isRunning) return;

    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    console.log('🛑 GameLoop stopped');
  }

  /**
   * 일시정지
   */
  public pause(): void {
    this.isPaused = true;
  }

  /**
   * 재개
   */
  public resume(): void {
    this.isPaused = false;
  }

  /**
   * 타겟 FPS 설정
   */
  public setTargetFPS(fps: number): void {
    this.targetFPS = Math.max(30, Math.min(144, fps));
    this.targetFrameTime = 1000 / this.targetFPS;
  }

  /**
   * 메인 루프 함수
   * requestAnimationFrame을 사용하여 브라우저와 동기화
   */
  private loop(currentTime: number = performance.now()): void {
    if (!this.isRunning) return;

    // 시간 델타 계산
    const deltaTime = Math.min(currentTime - this.lastTime, this.maxDeltaTime);
    this.lastTime = currentTime;

    if (!this.isPaused) {
      // 고정 시간 스텝 업데이트 (GameMaker 스타일)
      this.accumulator += deltaTime;

      // 프레임 스킵 방지
      if (this.accumulator >= this.targetFrameTime * this.frameSkipThreshold) {
        this.accumulator = this.targetFrameTime;
      }

      // 업데이트 실행
      while (this.accumulator >= this.targetFrameTime) {
        this.updateCallback(this.targetFrameTime);
        this.accumulator -= this.targetFrameTime;
      }

      // 렌더링 실행
      this.renderCallback();

      // FPS 계산
      this.updateFPS(currentTime);
    }

    // 다음 프레임 예약
    this.animationFrameId = requestAnimationFrame(this.loop.bind(this));
  }

  /**
   * FPS 계산 및 업데이트
   */
  private updateFPS(currentTime: number): void {
    this.frameCount++;

    if (currentTime - this.lastFPSUpdate >= 1000) {
      this.currentFPS = this.frameCount;
      this.frameCount = 0;
      this.lastFPSUpdate = currentTime;

      // 성능 모니터링 (개발 모드에서만)
      if (process.env['NODE_ENV'] === 'development') {
        this.logPerformanceStats();
      }
    }
  }

  /**
   * 성능 통계 로깅
   */
  private logPerformanceStats(): void {
    const actualFPS = this.currentFPS;
    const targetFPS = this.targetFPS;
    const efficiency = (actualFPS / targetFPS) * 100;

    if (efficiency < 90) {
      console.warn(
        `⚠️ Performance warning: ${actualFPS}/${targetFPS} FPS (${efficiency.toFixed(1)}% efficiency)`
      );
    }
  }

  /**
   * 현재 FPS 반환
   */
  public getCurrentFPS(): number {
    return this.currentFPS;
  }

  /**
   * 타겟 FPS 반환
   */
  public getTargetFPS(): number {
    return this.targetFPS;
  }

  /**
   * 루프 상태 반환
   */
  public isLoopRunning(): boolean {
    return this.isRunning;
  }

  public isLoopPaused(): boolean {
    return this.isPaused;
  }

  /**
   * 적응형 타이밍 활성화/비활성화
   */
  public setAdaptiveTiming(_enabled: boolean): void {
    // 향후 구현 예정
  }

  /**
   * 프레임 스킵 임계값 설정
   */
  public setFrameSkipThreshold(threshold: number): void {
    this.frameSkipThreshold = Math.max(1, Math.min(10, threshold));
  }
}
