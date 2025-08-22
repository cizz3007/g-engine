import { GameLoop } from './GameLoop';
import { ResourceManager } from './ResourceManager';
import { SceneManager } from './SceneManager';
import { InputManager } from './InputManager';
import { AudioManager } from './AudioManager';
import { Renderer } from './Renderer';
import { PerformanceMonitor } from './PerformanceMonitor';
import { LayerSystem } from './LayerSystem';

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

  // 엔진 상태
  private isRunning: boolean = false;
  private isPaused: boolean = false;
  private targetFPS: number = 60;
  private deltaTime: number = 0;
  private lastFrameTime: number = 0;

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
    this.performanceMonitor = new PerformanceMonitor();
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

    // 성능 모니터링 시작
    this.performanceMonitor.start();
  }

  /**
   * 엔진 시작
   */
  public start(): void {
    if (this.isRunning) {
      console.warn('Engine is already running');
      return;
    }

    this.isRunning = true;
    this.lastFrameTime = performance.now();

    console.log('🚀 G-Engine started successfully!');
    this.gameLoop.start(this.targetFPS);
  }

  /**
   * 엔진 정지
   */
  public stop(): void {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    this.gameLoop.stop();
    this.performanceMonitor.stop();

    console.log('🛑 G-Engine stopped');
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
}
