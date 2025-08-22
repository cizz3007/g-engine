import { AudioManager } from './AudioManager.js';
import { DebugManager } from './DebugManager.js';
import { ErrorTracker } from './ErrorTracker.js';
import { GameLoop } from './GameLoop.js';
import { InputManager } from './InputManager.js';
import { LayerSystem } from './LayerSystem.js';
import { Logger } from './Logger.js';
import { PerformanceMonitor } from './PerformanceMonitor.js';
import { Renderer } from './Renderer.js';
import { ResourceManager } from './ResourceManager.js';
import { SceneManager } from './SceneManager.js';

/**
 * G-Engine의 핵심 클래스
 * GameMaker의 기본 구조를 참고하여 설계
 * CPU와 메모리 사용률을 지속적으로 모니터링하고 최적화
 */
export class Engine {
  private static instance: Engine;

  // 핵심 시스템들
  private gameLoop!: GameLoop;
  private resourceManager!: ResourceManager;
  private sceneManager!: SceneManager;
  private inputManager!: InputManager;
  private audioManager!: AudioManager;
  private renderer!: Renderer;
  private performanceMonitor!: PerformanceMonitor;
  private layerSystem!: LayerSystem;

  // 디버깅 시스템
  private logger!: Logger;
  private errorTracker!: ErrorTracker;
  private debugManager!: DebugManager;

  // 엔진 상태
  private isRunning: boolean = false;
  private isPaused: boolean = false;
  private targetFPS: number = 60;
  private deltaTime: number = 0;
  private lastFrameTime: number = 0;
  private startTime: number = Date.now();

  // 성능 최적화 설정
  private maxFrameTime: number = 1000 / 30; // 최소 30 FPS 보장

  private constructor() {
    this.initializeSystems();
  }

  public static getInstance(): Engine {
    if (!Engine.instance) {
      Engine.instance = new Engine();
    }
    return Engine.instance;
  }

  /**
   * 모든 핵심 시스템을 초기화
   */
  private initializeSystems(): void {
    try {
      // 디버깅 시스템 초기화
      this.debugManager = DebugManager.getInstance();
      this.logger = Logger.getInstance();
      this.errorTracker = ErrorTracker.getInstance();

      // 성능 모니터와 연결
      this.performanceMonitor = new PerformanceMonitor();
      this.logger.setPerformanceMonitor(this.performanceMonitor);
      this.errorTracker.setPerformanceMonitor(this.performanceMonitor);

      // 핵심 시스템들 초기화
      this.resourceManager = new ResourceManager();
      this.sceneManager = new SceneManager();
      this.inputManager = new InputManager();
      this.audioManager = new AudioManager();
      this.renderer = new Renderer();
      this.layerSystem = LayerSystem.getInstance();
      this.gameLoop = new GameLoop(
        this.update.bind(this),
        this.render.bind(this)
      );

      // 디버깅 시스템 시작
      this.debugManager.initialize();
      this.performanceMonitor.start();

      this.logger.info('engine', 'All systems initialized successfully');
    } catch (error) {
      console.error('Failed to initialize systems:', error);
      if (this.errorTracker) {
        this.errorTracker.trackError(
          'engine',
          'initializeSystems',
          error as Error,
          [],
          'Engine'
        );
      }
    }
  }

  /**
   * 엔진 시작
   */
  public start(): void {
    try {
      if (this.isRunning) {
        this.logger.warn('engine', 'Engine is already running');
        return;
      }

      this.isRunning = true;
      this.lastFrameTime = performance.now();

      this.logger.info('engine', 'G-Engine started successfully');
      this.gameLoop.start(this.targetFPS);
    } catch (error) {
      this.logger.error(
        'engine',
        'Failed to start engine',
        { isRunning: this.isRunning },
        error as Error
      );
      this.errorTracker.trackError(
        'engine',
        'start',
        error as Error,
        [],
        'Engine'
      );
    }
  }

  /**
   * 엔진 정지
   */
  public stop(): void {
    try {
      if (!this.isRunning) {
        return;
      }

      this.isRunning = false;
      this.gameLoop.stop();
      this.performanceMonitor.stop();

      this.logger.info('engine', 'G-Engine stopped');
    } catch (error) {
      this.logger.error(
        'engine',
        'Failed to stop engine',
        { isRunning: this.isRunning },
        error as Error
      );
      this.errorTracker.trackError(
        'engine',
        'stop',
        error as Error,
        [],
        'Engine'
      );
    }
  }

  /**
   * 일시정지/재개
   */
  public togglePause(): void {
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      this.gameLoop.pause();
      console.log('⏸️ Engine paused');
    } else {
      this.gameLoop.resume();
      console.log('▶️ Engine resumed');
    }
  }

  /**
   * 메인 업데이트 루프
   * GameMaker의 Step 이벤트와 유사
   */
  private update(): void {
    if (!this.isRunning || this.isPaused) return;

    const currentTime = performance.now();
    this.deltaTime = Math.min(
      currentTime - this.lastFrameTime,
      this.maxFrameTime
    );
    this.lastFrameTime = currentTime;

    // 성능 모니터링
    this.performanceMonitor.beginFrame();

    // 입력 처리
    this.inputManager.update();

    // 레이어 시스템 업데이트
    this.layerSystem.update(this.deltaTime);

    // 현재 씬 업데이트
    this.sceneManager.update(this.deltaTime);

    // 오디오 업데이트
    this.audioManager.update(this.deltaTime);

    // 성능 모니터링 종료
    this.performanceMonitor.endFrame();
  }

  /**
   * 메인 렌더링 루프
   * GameMaker의 Draw 이벤트와 유사
   */
  private render(): void {
    if (!this.isRunning) return;

    // 렌더링 시작
    this.renderer.beginFrame();

    // 레이어 시스템 렌더링
    this.layerSystem.render(this.renderer.getContext());

    // 현재 씬 렌더링
    this.sceneManager.render(this.renderer);

    // UI 렌더링
    this.renderer.renderUI();

    // 렌더링 완료
    this.renderer.endFrame();
  }

  /**
   * FPS 설정
   */
  public setTargetFPS(fps: number): void {
    this.targetFPS = Math.max(30, Math.min(144, fps));
    this.maxFrameTime = 1000 / this.targetFPS;

    if (this.isRunning) {
      this.gameLoop.setTargetFPS(this.targetFPS);
    }
  }

  /**
   * 성능 통계 반환
   */
  public getPerformanceStats() {
    return this.performanceMonitor.getStats();
  }

  /**
   * 메모리 사용량 반환
   */
  public getMemoryUsage() {
    return this.performanceMonitor.getMemoryUsage();
  }

  /**
   * CPU 사용률 반환
   */
  public getCPUUsage() {
    return this.performanceMonitor.getCPUUsage();
  }

  /**
   * 성능 모니터 가져오기
   */
  public getPerformanceMonitor() {
    return this.performanceMonitor;
  }

  // Getter 메서드들
  public getResourceManager(): ResourceManager {
    return this.resourceManager;
  }
  public getSceneManager(): SceneManager {
    return this.sceneManager;
  }
  public getInputManager(): InputManager {
    return this.inputManager;
  }
  public getAudioManager(): AudioManager {
    return this.audioManager;
  }
  public getRenderer(): Renderer {
    return this.renderer;
  }
  public getLayerSystem(): LayerSystem {
    return this.layerSystem;
  }
  public getDeltaTime(): number {
    return this.deltaTime;
  }
  public isEngineRunning(): boolean {
    return this.isRunning;
  }
  public isEnginePaused(): boolean {
    return this.isPaused;
  }

  // 디버깅 관련 메서드들
  /**
   * 디버그 정보 반환
   */
  public getDebugInfo(): any {
    return {
      engine: {
        isRunning: this.isRunning,
        isPaused: this.isPaused,
        targetFPS: this.targetFPS,
        deltaTime: this.deltaTime,
      },
      debug: this.debugManager.getDebugInfo(),
      logger: this.logger.getStats(),
      errors: this.errorTracker.getErrorStats(),
      performance: this.performanceMonitor.getStats(),
    };
  }

  /**
   * 디버그 리포트 생성
   */
  public createDebugReport(): any {
    return {
      timestamp: new Date().toISOString(),
      engine: this.getDebugInfo(),
      debugReport: this.debugManager.createDebugReport(),
      logs: this.logger.exportLogs(),
      errors: this.errorTracker.exportErrors(),
    };
  }

  /**
   * 로그 내보내기
   */
  public exportLogs(): string {
    return this.logger.exportLogs();
  }

  /**
   * 에러 내보내기
   */
  public exportErrors(): string {
    return this.errorTracker.exportErrors();
  }

  /**
   * 디버그 설정 변경
   */
  public setDebugConfig(config: any): void {
    this.debugManager.setConfig(config);
  }

  /**
   * 로그 레벨 설정
   */
  public setLogLevel(level: number): void {
    this.logger.setConfig({ level });
  }

  /**
   * 에러 추적 활성화/비활성화
   */
  public setErrorTracking(enabled: boolean): void {
    this.debugManager.setConfig({
      features: {
        errorTracking: enabled,
        logging: this.debugManager.getConfig().features.logging,
        performanceMonitoring:
          this.debugManager.getConfig().features.performanceMonitoring,
        stackTraces: this.debugManager.getConfig().features.stackTraces,
        sourceMaps: this.debugManager.getConfig().features.sourceMaps,
        hotReload: this.debugManager.getConfig().features.hotReload,
        inspector: this.debugManager.getConfig().features.inspector,
      },
    });
  }

  /**
   * 성능 모니터링 활성화/비활성화
   */
  public setPerformanceMonitoring(enabled: boolean): void {
    this.debugManager.setConfig({
      features: {
        performanceMonitoring: enabled,
        logging: this.debugManager.getConfig().features.logging,
        errorTracking: this.debugManager.getConfig().features.errorTracking,
        stackTraces: this.debugManager.getConfig().features.stackTraces,
        sourceMaps: this.debugManager.getConfig().features.sourceMaps,
        hotReload: this.debugManager.getConfig().features.hotReload,
        inspector: this.debugManager.getConfig().features.inspector,
      },
    });
  }

  /**
   * 디버그 통계 반환
   */
  public getDebugStats(): any {
    return {
      engine: {
        uptime: Date.now() - this.startTime,
        isRunning: this.isRunning,
        isPaused: this.isPaused,
      },
      debug: this.debugManager.getStats(),
      logger: this.logger.getStats(),
      errors: this.errorTracker.getErrorStats(),
      performance: this.performanceMonitor.getStats(),
    };
  }
}
