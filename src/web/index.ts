// Web 환경용 G-Engine 엔트리 포인트

import { IEvent } from '../core/EventManager';
import { GameObject } from '../core/GameObject';
import { LayerSystem } from '../core/LayerSystem';
import { Transform } from '../core/Transform';
import { Vector2 } from '../math/Vector2';

// 테스트용 게임 오브젝트 클래스
class TestGameObject extends GameObject {
  private velocity: Vector2;
  private color: string;

  constructor(name: string, color: string = '#ffffff') {
    super();
    this.name = name;
    this.color = color;
    this.velocity = new Vector2(
      (Math.random() - 0.5) * 100, // -50 ~ 50
      (Math.random() - 0.5) * 100
    );

    // Transform 컴포넌트 추가
    this.addComponent(new Transform());
  }

  override onEvent(event: IEvent): void {
    switch (event.type) {
      case 'step':
        this.update(event.data?.deltaTime || 0);
        break;
      case 'draw':
        this.draw(event.data?.context);
        break;
    }
  }

  public override update(deltaTime: number): void {
    const transform = this.getComponent(Transform);
    if (transform) {
      // 현재 위치 가져오기
      const currentPos = transform.getWorldPosition();

      // 속도에 따라 위치 업데이트
      const velocityDelta = this.velocity.clone();
      velocityDelta.multiplyScalar(deltaTime);
      const newPos = Vector2.add(currentPos, velocityDelta);

      // 화면 경계에서 반사
      const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
      if (canvas) {
        if (newPos.x <= 0 || newPos.x >= canvas.width) {
          this.velocity.x *= -1;
          newPos.x = Math.max(0, Math.min(canvas.width, newPos.x));
        }
        if (newPos.y <= 0 || newPos.y >= canvas.height) {
          this.velocity.y *= -1;
          newPos.y = Math.max(0, Math.min(canvas.height, newPos.y));
        }
      }

      transform.setPosition(newPos.x, newPos.y);
    }
  }

  private draw(context: CanvasRenderingContext2D): void {
    if (!context) return;

    const transform = this.getComponent(Transform);
    if (transform) {
      const pos = transform.getWorldPosition();

      // 간단한 원 그리기
      context.fillStyle = this.color;
      context.beginPath();
      context.arc(pos.x, pos.y, 10, 0, Math.PI * 2);
      context.fill();

      // 이름 표시
      context.fillStyle = '#ffffff';
      context.font = '12px Arial';
      context.fillText(this.name, pos.x - 20, pos.y - 15);
    }
  }
}

// 웹 애플리케이션 클래스
class WebGameApp {
  private layerSystem: LayerSystem;
  private canvas: HTMLCanvasElement;
  private context: CanvasRenderingContext2D;
  private fpsCounter: HTMLElement | null;
  private layerCounter: HTMLElement | null;
  private objectCounter: HTMLElement | null;
  private lastTime: number = 0;
  private frameCount: number = 0;

  constructor() {
    this.layerSystem = LayerSystem.getInstance();

    // Canvas 요소 가져오기
    this.canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
    if (!this.canvas) {
      throw new Error('Canvas 요소를 찾을 수 없습니다.');
    }

    const context = this.canvas.getContext('2d');
    if (!context) {
      throw new Error('2D 렌더링 컨텍스트를 가져올 수 없습니다.');
    }
    this.context = context;

    // UI 요소들 가져오기
    this.fpsCounter = document.getElementById('fpsCounter');
    this.layerCounter = document.getElementById('layerCount');
    this.objectCounter = document.getElementById('objectCount');
  }

  async initialize(): Promise<void> {
    console.log('🚀 G-Engine Web 애플리케이션 초기화 중...');

    // 테스트 오브젝트들 생성
    this.createTestObjects();

    console.log('✅ 초기화 완료!');
  }

  private createTestObjects(): void {
    console.log('🎮 테스트 오브젝트 생성 중...');

    // 다양한 레이어에 오브젝트들 추가
    const backgroundLayer = this.layerSystem.getLayer('background');
    const objectLayer = this.layerSystem.getLayer('objects');
    const instanceLayer = this.layerSystem.getLayer('instances');

    if (backgroundLayer) {
      // 배경 오브젝트들
      for (let i = 0; i < 3; i++) {
        const bgObj = new TestGameObject(`배경${i + 1}`, '#444444');
        const transform = bgObj.getComponent(Transform);
        if (transform) {
          transform.setPosition(
            Math.random() * this.canvas.width,
            Math.random() * this.canvas.height
          );
        }
        backgroundLayer.addGameObject(bgObj);
      }
    }

    if (objectLayer) {
      // 일반 오브젝트들
      for (let i = 0; i < 5; i++) {
        const obj = new TestGameObject(`오브젝트${i + 1}`, '#00aaff');
        const transform = obj.getComponent(Transform);
        if (transform) {
          transform.setPosition(
            Math.random() * this.canvas.width,
            Math.random() * this.canvas.height
          );
        }
        objectLayer.addGameObject(obj);
      }
    }

    if (instanceLayer) {
      // 인스턴스 오브젝트들
      for (let i = 0; i < 7; i++) {
        const instance = new TestGameObject(`인스턴스${i + 1}`, '#ff6600');
        const transform = instance.getComponent(Transform);
        if (transform) {
          transform.setPosition(
            Math.random() * this.canvas.width,
            Math.random() * this.canvas.height
          );
        }
        instanceLayer.addGameObject(instance);
      }
    }

    console.log('✅ 테스트 오브젝트 생성 완료!');
  }

  start(): void {
    console.log('🎯 게임 루프 시작!');
    this.gameLoop(0);
  }

  private gameLoop = (currentTime: number): void => {
    // FPS 계산
    if (currentTime - this.lastTime >= 1000) {
      if (this.fpsCounter) {
        this.fpsCounter.textContent = this.frameCount.toString();
      }
      this.frameCount = 0;
      this.lastTime = currentTime;
    }
    this.frameCount++;

    // 화면 클리어
    this.context.fillStyle = '#000000';
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // 레이어 시스템 업데이트 및 렌더링
    this.layerSystem.update(16.67); // 60 FPS 기준
    this.layerSystem.render(this.context);

    // UI 업데이트
    this.updateUI();

    // 다음 프레임 요청
    requestAnimationFrame(this.gameLoop);
  };

  private updateUI(): void {
    const stats = this.layerSystem.getStats();

    if (this.layerCounter) {
      this.layerCounter.textContent = stats.totalLayers.toString();
    }

    if (this.objectCounter) {
      this.objectCounter.textContent = stats.totalGameObjects.toString();
    }
  }
}

// DOM 로드 완료 후 애플리케이션 시작
document.addEventListener('DOMContentLoaded', async () => {
  try {
    console.log('🌟 G-Engine Web 애플리케이션을 시작합니다...');

    const app = new WebGameApp();
    await app.initialize();
    app.start();
  } catch (error) {
    console.error('❌ 애플리케이션 초기화 실패:', error);
  }
});

// 전역 오류 처리
window.addEventListener('error', event => {
  console.error('❌ 전역 오류:', event.error);
});

window.addEventListener('unhandledrejection', event => {
  console.error('❌ 처리되지 않은 Promise 거부:', event.reason);
});
