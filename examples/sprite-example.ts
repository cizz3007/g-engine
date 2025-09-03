import { Engine } from '../src/core/Engine';
import { GameObject } from '../src/core/GameObject';
import { Sprite } from '../src/core/Sprite';
import { SpriteManager } from '../src/core/SpriteManager';
import { AABB, CollisionShapeType } from '../src/physics/CollisionShape';
import { Vector2 } from '../src/math/Vector2';
import { logger } from '../src/core/Logger';

/**
 * 스프라이트 시스템 예제
 * 스프라이트 로드, 애니메이션, 충돌 영역 설정 등을 테스트
 */
export class SpriteExample {
  private engine: Engine;
  private spriteManager: SpriteManager;
  private gameObjects: GameObject[] = [];

  constructor() {
    this.engine = Engine.getInstance();
    this.spriteManager = SpriteManager.getInstance();
  }

  /**
   * 예제 실행
   */
  public async run(): Promise<void> {
    logger.info('sprite', '🎨 스프라이트 시스템 예제를 시작합니다...');

    try {
      // 엔진 시작
      this.engine.start();

      // 스프라이트 로드
      await this.loadSprites();

      // 게임 오브젝트 생성
      this.createGameObjects();

      // 애니메이션 설정
      this.setupAnimations();

      // 충돌 영역 설정
      this.setupCollisions();

      // 10초 후 정리
      setTimeout(() => {
        this.cleanup();
      }, 10000);

      logger.info('sprite', '✅ 스프라이트 예제가 성공적으로 시작되었습니다!');

    } catch (error) {
      logger.error('sprite', '스프라이트 예제 실행 실패', {}, error as Error);
      throw error;
    }
  }

  /**
   * 스프라이트 리소스 로드
   */
  private async loadSprites(): Promise<void> {
    logger.info('sprite', '📁 스프라이트 리소스를 로드합니다...');

    try {
      // 기본 리소스 폴더의 스프라이트들 로드
      const resourcePath = '/src/resources/';
      const spriteFiles = [
        'Agu_Digitama.png',
        'Agu2006_Digitama.png',
        'Angora_Digitama.png',
        'Baku_Digitama.png',
        'Bear_Digitama.png',
        'V_Digitama.png'
      ];

      for (const file of spriteFiles) {
        try {
          const sprite = await this.spriteManager.loadSprite(
            file, 
            resourcePath + file, 
            file.replace('.png', '')
          );
          logger.info('sprite', `✅ ${file} 로드 완료`);
        } catch (error) {
          logger.warn('sprite', `⚠️ ${file} 로드 실패`, { error });
        }
      }

      // 스프라이트 시트 예제 (가상)
      logger.info('sprite', '📋 스프라이트 시트 예제를 생성합니다...');
      
      // 실제 이미지가 없으므로 가상의 시트 정보만 생성
      const virtualSheet = {
        id: 'virtual_sheet',
        name: '가상 스프라이트 시트',
        path: '/virtual/sheet.png',
        tileWidth: 32,
        tileHeight: 32,
        columns: 8,
        rows: 4,
        loaded: false,
        sprite: new Sprite()
      };

      logger.info('sprite', '📊 로드된 스프라이트 통계', this.spriteManager.getStats());

    } catch (error) {
      logger.error('sprite', '스프라이트 로드 실패', {}, error as Error);
      throw error;
    }
  }

  /**
   * 게임 오브젝트 생성
   */
  private createGameObjects(): void {
    logger.info('sprite', '🎮 게임 오브젝트를 생성합니다...');

    try {
      // 스프라이트가 있는 게임 오브젝트들 생성
      const spriteIds = this.spriteManager.getAllSpriteIds();
      
      spriteIds.forEach((id, index) => {
        const gameObject = new GameObject(`Sprite_${id}_${index}`);
        
        // 위치 설정 (원형으로 배치)
        const angle = (index / spriteIds.length) * Math.PI * 2;
        const radius = 200;
        gameObject.transform.position.set(
          Math.cos(angle) * radius + 400,
          Math.sin(angle) * radius + 300
        );

        // 스프라이트 컴포넌트 추가
        const spriteComponent = new Sprite();
        gameObject.addComponent(spriteComponent);

        // 이미지 로드
        const spriteInfo = this.spriteManager.getSpriteInfo(id);
        if (spriteInfo) {
          spriteComponent.loadImage(spriteInfo.path);
        }

        // 회전 애니메이션
        gameObject.transform.rotation = angle;

        this.gameObjects.push(gameObject);
      });

      logger.info('sprite', `✅ ${this.gameObjects.length}개의 게임 오브젝트가 생성되었습니다`);

    } catch (error) {
      logger.error('sprite', '게임 오브젝트 생성 실패', {}, error as Error);
      throw error;
    }
  }

  /**
   * 애니메이션 설정
   */
  private setupAnimations(): void {
    logger.info('sprite', '🎬 애니메이션을 설정합니다...');

    try {
      this.gameObjects.forEach((gameObject, index) => {
        const spriteComponent = gameObject.getComponent('Sprite') as Sprite;
        if (!spriteComponent) return;

        // 간단한 회전 애니메이션
        const rotationSpeed = 0.5 + (index * 0.2);
        
        // 스케일 애니메이션
        const scaleSpeed = 0.001 + (index * 0.0005);
        let scaleDirection = 1;

        // 매 프레임 업데이트
        gameObject.addEventListener('step', () => {
          // 회전
          gameObject.transform.rotation += rotationSpeed;
          
          // 스케일 (펄스 효과)
          const currentScale = gameObject.transform.scale.x;
          if (currentScale > 1.5 || currentScale < 0.5) {
            scaleDirection *= -1;
          }
          gameObject.transform.scale.x += scaleSpeed * scaleDirection;
          gameObject.transform.scale.y += scaleSpeed * scaleDirection;
        });
      });

      logger.info('sprite', '✅ 애니메이션이 설정되었습니다');

    } catch (error) {
      logger.error('sprite', '애니메이션 설정 실패', {}, error as Error);
      throw error;
    }
  }

  /**
   * 충돌 영역 설정
   */
  private setupCollisions(): void {
    logger.info('sprite', '💥 충돌 영역을 설정합니다...');

    try {
      this.gameObjects.forEach((gameObject, index) => {
        const spriteComponent = gameObject.getComponent('Sprite') as Sprite;
        if (!spriteComponent) return;

        // 충돌 영역 생성 (AABB)
        const collisionShape = new AABB(
          new Vector2(0, 0),
          32 + (index * 8), // 크기를 다르게 설정
          32 + (index * 8)
        );

        // 충돌 영역 설정
        spriteComponent.setCollisionShape(collisionShape);
        
        // 오프셋 설정
        spriteComponent.setCollisionOffset(new Vector2(0, 0));

        logger.debug('sprite', `충돌 영역 설정 완료: ${gameObject.name}`, {
          width: collisionShape.width,
          height: collisionShape.height
        });
      });

      logger.info('sprite', '✅ 충돌 영역이 설정되었습니다');

    } catch (error) {
      logger.error('sprite', '충돌 영역 설정 실패', {}, error as Error);
      throw error;
    }
  }

  /**
   * 성능 모니터링
   */
  private startPerformanceMonitoring(): void {
    logger.info('sprite', '📊 성능 모니터링을 시작합니다...');

    const interval = setInterval(() => {
      try {
        const stats = this.spriteManager.getStats();
        const engineStats = this.engine.getPerformanceStats();
        
        logger.info('sprite', '📈 성능 통계', {
          spriteStats: stats,
          engineStats: engineStats
        });

        // 메모리 사용량이 높으면 최적화
        if (stats.memoryUsage > 50 * 1024 * 1024) { // 50MB
          logger.warn('sprite', '⚠️ 메모리 사용량이 높습니다. 최적화를 실행합니다...');
          this.spriteManager.optimizeMemory();
        }

      } catch (error) {
        logger.error('sprite', '성능 모니터링 오류', {}, error as Error);
      }
    }, 2000);

    // 10초 후 모니터링 중지
    setTimeout(() => {
      clearInterval(interval);
    }, 10000);
  }

  /**
   * 정리 작업
   */
  private cleanup(): void {
    logger.info('sprite', '🧹 예제를 정리합니다...');

    try {
      // 게임 오브젝트 정리
      this.gameObjects.forEach(gameObject => {
        gameObject.destroy();
      });
      this.gameObjects = [];

      // 스프라이트 매니저 정리
      this.spriteManager.unloadAll();

      // 엔진 정지
      this.engine.stop();

      logger.info('sprite', '✅ 스프라이트 예제가 완료되었습니다!');

    } catch (error) {
      logger.error('sprite', '정리 작업 실패', {}, error as Error);
    }
  }

  /**
   * 예제 상태 확인
   */
  public getStatus(): {
    isRunning: boolean;
    gameObjectCount: number;
    spriteCount: number;
    memoryUsage: number;
  } {
    const stats = this.spriteManager.getStats();
    
    return {
      isRunning: this.engine.isRunning(),
      gameObjectCount: this.gameObjects.length,
      spriteCount: stats.totalSprites,
      memoryUsage: stats.memoryUsage
    };
  }
}

// 개발 모드에서 자동 실행
if (process.env['NODE_ENV'] === 'development') {
  const spriteExample = new SpriteExample();
  
  spriteExample.run().catch(error => {
    console.error('스프라이트 예제 실행 실패:', error);
  });
}

