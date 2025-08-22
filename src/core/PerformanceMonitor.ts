/**
 * 고성능 성능 모니터링 시스템
 * CPU, 메모리, GPU 사용률을 실시간으로 추적
 * GameMaker의 디버그 시스템을 참고하여 설계
 */
export class PerformanceMonitor {
  private isMonitoring: boolean = false;
  private monitoringInterval: number | null = null;

  // 성능 통계
  private frameTimes: number[] = [];
  private frameTimeIndex: number = 0;
  private frameTimeWindow: number = 60; // 60프레임 윈도우

  // 메모리 사용량
  private memoryUsage: NodeJS.MemoryUsage | null = null;
  private memoryHistory: Array<{
    timestamp: number;
    usage: NodeJS.MemoryUsage;
  }> = [];
  private maxMemoryHistory: number = 300; // 5분간의 기록 (60fps * 5분)

  // CPU 사용률 추정
  private cpuUsage: number = 0;
  private lastCpuCheck: number = 0;
  private cpuCheckInterval: number = 1000; // 1초마다 체크

  // 성능 경고 임계값
  private memoryWarningThreshold: number = 0.8; // 80% 사용 시 경고
  private frameTimeWarningThreshold: number = 16.67; // 60fps 기준
  private cpuWarningThreshold: number = 0.9; // 90% 사용 시 경고

  // 프레임별 성능 추적
  private frameStartTime: number = 0;
  private frameEndTime: number = 0;
  private frameDuration: number = 0;

  constructor() {
    this.initializeMonitoring();
  }

  /**
   * 모니터링 초기화
   */
  private initializeMonitoring(): void {
    // 프레임 시간 배열 초기화
    this.frameTimes = new Array(this.frameTimeWindow).fill(0);

    // 메모리 사용량 초기 체크
    if (typeof process !== 'undefined' && process.memoryUsage) {
      this.memoryUsage = process.memoryUsage();
    }
  }

  /**
   * 성능 모니터링 시작
   */
  public start(): void {
    if (this.isMonitoring) return;

    this.isMonitoring = true;
    this.monitoringInterval = setInterval(() => {
      this.updateSystemMetrics();
    }, 100) as any; // 100ms마다 업데이트

    console.log('📊 Performance monitoring started');
  }

  /**
   * 성능 모니터링 정지
   */
  public stop(): void {
    if (!this.isMonitoring) return;

    this.isMonitoring = false;
    if (this.monitoringInterval !== null) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }

    console.log('📊 Performance monitoring stopped');
  }

  /**
   * 프레임 시작
   */
  public beginFrame(): void {
    this.frameStartTime = performance.now();
  }

  /**
   * 프레임 종료
   */
  public endFrame(): void {
    this.frameEndTime = performance.now();
    this.frameDuration = this.frameEndTime - this.frameStartTime;

    // 프레임 시간 기록
    this.recordFrameTime(this.frameDuration);

    // 성능 경고 체크
    this.checkPerformanceWarnings();
  }

  /**
   * 프레임 시간 기록
   */
  private recordFrameTime(frameTime: number): void {
    this.frameTimes[this.frameTimeIndex] = frameTime;
    this.frameTimeIndex = (this.frameTimeIndex + 1) % this.frameTimeWindow;
  }

  /**
   * 시스템 메트릭 업데이트
   */
  private updateSystemMetrics(): void {
    const currentTime = performance.now();

    // 메모리 사용량 업데이트
    if (typeof process !== 'undefined' && process.memoryUsage) {
      this.memoryUsage = process.memoryUsage();

      // 메모리 히스토리 기록
      this.memoryHistory.push({
        timestamp: currentTime,
        usage: { ...this.memoryUsage },
      });

      // 오래된 기록 제거
      if (this.memoryHistory.length > this.maxMemoryHistory) {
        this.memoryHistory.shift();
      }
    }

    // CPU 사용률 추정 (간단한 방법)
    if (currentTime - this.lastCpuCheck >= this.cpuCheckInterval) {
      this.estimateCPUUsage();
      this.lastCpuCheck = currentTime;
    }
  }

  /**
   * CPU 사용률 추정 (간단한 방법)
   * 실제 CPU 사용률은 OS 레벨에서 측정해야 하지만,
   * 프레임 시간과 메모리 사용량을 기반으로 추정
   */
  private estimateCPUUsage(): void {
    const avgFrameTime = this.getAverageFrameTime();
    const targetFrameTime = 1000 / 60; // 60fps 기준

    // 프레임 시간이 길수록 CPU 사용률이 높다고 추정
    const frameTimeRatio = avgFrameTime / targetFrameTime;
    this.cpuUsage = Math.min(1, Math.max(0, frameTimeRatio * 0.8));
  }

  /**
   * 성능 경고 체크
   */
  private checkPerformanceWarnings(): void {
    const warnings: string[] = [];

    // 메모리 사용량 경고
    if (this.memoryUsage) {
      const memoryUsageRatio =
        this.memoryUsage.heapUsed / this.memoryUsage.heapTotal;
      if (memoryUsageRatio > this.memoryWarningThreshold) {
        warnings.push(
          `High memory usage: ${(memoryUsageRatio * 100).toFixed(1)}%`
        );
      }
    }

    // 프레임 시간 경고
    const avgFrameTime = this.getAverageFrameTime();
    if (avgFrameTime > this.frameTimeWarningThreshold) {
      warnings.push(`High frame time: ${avgFrameTime.toFixed(2)}ms`);
    }

    // CPU 사용률 경고
    if (this.cpuUsage > this.cpuWarningThreshold) {
      warnings.push(`High CPU usage: ${(this.cpuUsage * 100).toFixed(1)}%`);
    }

    // 경고 로깅
    if (warnings.length > 0) {
      console.warn('⚠️ Performance warnings:', warnings.join(', '));
    }
  }

  /**
   * 평균 프레임 시간 계산
   */
  private getAverageFrameTime(): number {
    const validTimes = this.frameTimes.filter(time => time > 0);
    if (validTimes.length === 0) return 0;

    return validTimes.reduce((sum, time) => sum + time, 0) / validTimes.length;
  }

  /**
   * 성능 통계 반환
   */
  public getStats() {
    const avgFrameTime = this.getAverageFrameTime();
    const currentFPS = avgFrameTime > 0 ? 1000 / avgFrameTime : 0;

    return {
      fps: {
        current: Math.round(currentFPS),
        target: 60,
        average: Math.round(1000 / avgFrameTime),
      },
      frameTime: {
        current: this.frameDuration,
        average: avgFrameTime,
        min: Math.min(...this.frameTimes.filter(t => t > 0)),
        max: Math.max(...this.frameTimes.filter(t => t > 0)),
      },
      memory: this.memoryUsage
        ? {
            heapUsed: this.memoryUsage.heapUsed,
            heapTotal: this.memoryUsage.heapTotal,
            external: this.memoryUsage.external,
            rss: this.memoryUsage.rss,
          }
        : null,
      cpu: {
        estimated: this.cpuUsage,
        percentage: Math.round(this.cpuUsage * 100),
      },
      warnings: this.getActiveWarnings(),
    };
  }

  /**
   * 메모리 사용량 반환
   */
  public getMemoryUsage(): NodeJS.MemoryUsage | null {
    return this.memoryUsage;
  }

  /**
   * CPU 사용률 반환
   */
  public getCPUUsage(): number {
    return this.cpuUsage;
  }

  /**
   * 활성 경고 목록 반환
   */
  private getActiveWarnings(): string[] {
    const warnings: string[] = [];

    if (this.memoryUsage) {
      const memoryUsageRatio =
        this.memoryUsage.heapUsed / this.memoryUsage.heapTotal;
      if (memoryUsageRatio > this.memoryWarningThreshold) {
        warnings.push('high_memory');
      }
    }

    const avgFrameTime = this.getAverageFrameTime();
    if (avgFrameTime > this.frameTimeWarningThreshold) {
      warnings.push('high_frame_time');
    }

    if (this.cpuUsage > this.cpuWarningThreshold) {
      warnings.push('high_cpu');
    }

    return warnings;
  }

  /**
   * 메모리 히스토리 반환
   */
  public getMemoryHistory(): Array<{
    timestamp: number;
    usage: NodeJS.MemoryUsage;
  }> {
    return [...this.memoryHistory];
  }

  /**
   * 성능 최적화 제안 반환
   */
  public getOptimizationSuggestions(): string[] {
    const suggestions: string[] = [];
    const stats = this.getStats();

    if (stats.fps.current < 50) {
      suggestions.push('Consider reducing object count or complexity');
      suggestions.push('Optimize rendering pipeline');
      suggestions.push('Use object pooling for frequently created objects');
    }

    if (stats.memory && stats.memory.heapUsed / stats.memory.heapTotal > 0.7) {
      suggestions.push('Implement garbage collection optimization');
      suggestions.push('Use object pooling to reduce memory allocation');
      suggestions.push('Consider reducing texture quality or size');
    }

    if (stats.cpu.percentage > 80) {
      suggestions.push('Optimize update loops');
      suggestions.push('Reduce physics calculations');
      suggestions.push('Use spatial partitioning for collision detection');
    }

    return suggestions;
  }
}
