import { Vector2 } from '../math/Vector2';
import { CollisionShape, AABB, CollisionShapeType } from '../physics/CollisionShape';

import { Component } from './Component';

/**
 * 스프라이트 이미지 정보
 */
export interface SpriteImage {
  src: string;
  width: number;
  height: number;
  loaded: boolean;
  element?: HTMLImageElement;
}

/**
 * 스프라이트 애니메이션 프레임
 */
export interface AnimationFrame {
  x: number;
  y: number;
  width: number;
  height: number;
  duration: number;
}

/**
 * 스프라이트 애니메이션
 */
export interface Animation {
  name: string;
  frames: AnimationFrame[];
  loop: boolean;
  speed: number;
}

/**
 * 스프라이트 컴포넌트
 * 이미지 렌더링, 애니메이션, 충돌 영역 관리
 */
export class Sprite extends Component {
  // 이미지 속성
  private image: SpriteImage | null = null;
  private sourceRect: { x: number; y: number; width: number; height: number };
  private destRect: { x: number; y: number; width: number; height: number };
  
  // 애니메이션 속성
  private animations: Map<string, Animation> = new Map();
  private currentAnimation: string | null = null;
  private currentFrame: number = 0;
  private frameTimer: number = 0;
  
  // 충돌 영역
  private collisionShape: CollisionShape | null = null;
  private collisionOffset: Vector2 = new Vector2();
  
  // 렌더링 속성
  public alpha: number = 1.0;
  public rotation: number = 0;
  public scale: Vector2 = new Vector2(1, 1);
  public flipX: boolean = false;
  public flipY: boolean = false;

  constructor() {
    super();
    this.sourceRect = { x: 0, y: 0, width: 0, height: 0 };
    this.destRect = { x: 0, y: 0, width: 0, height: 0 };
  }

  /**
   * 이미지 로드
   */
  public loadImage(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.image = {
          src,
          width: img.naturalWidth,
          height: img.naturalHeight,
          loaded: true,
          element: img
        };
        
        // 소스 사각형을 전체 이미지로 설정
        this.sourceRect = {
          x: 0,
          y: 0,
          width: img.naturalWidth,
          height: img.naturalHeight
        };
        
        // 목적지 사각형을 소스와 동일하게 설정
        this.destRect = { ...this.sourceRect };
        
        resolve();
      };
      
      img.onerror = () => {
        reject(new Error(`Failed to load image: ${src}`));
      };
      
      img.src = src;
    });
  }

  /**
   * 소스 사각형 설정 (스프라이트 시트에서 특정 영역 선택)
   */
  public setSourceRect(x: number, y: number, width: number, height: number): void {
    this.sourceRect = { x, y, width, height };
    this.destRect = { ...this.sourceRect };
  }

  /**
   * 목적지 사각형 설정 (화면에 그려질 영역)
   */
  public setDestRect(x: number, y: number, width: number, height: number): void {
    this.destRect = { x, y, width, height };
  }

  /**
   * 애니메이션 추가
   */
  public addAnimation(name: string, animation: Animation): void {
    this.animations.set(name, animation);
  }

  /**
   * 애니메이션 재생
   */
  public playAnimation(name: string, reset: boolean = true): boolean {
    if (!this.animations.has(name)) {
      return false;
    }
    
    if (this.currentAnimation !== name || reset) {
      this.currentAnimation = name;
      this.currentFrame = 0;
      this.frameTimer = 0;
    }
    
    return true;
  }

  /**
   * 애니메이션 정지
   */
  public stopAnimation(): void {
    this.currentAnimation = null;
    this.currentFrame = 0;
    this.frameTimer = 0;
  }

  /**
   * 충돌 영역 설정
   */
  public setCollisionShape(shape: CollisionShape): void {
    this.collisionShape = shape;
    this.updateCollisionPosition();
  }

  /**
   * 충돌 영역 오프셋 설정
   */
  public setCollisionOffset(offset: Vector2): void {
    this.collisionOffset.copyFrom(offset);
    this.updateCollisionPosition();
  }

  /**
   * 충돌 영역 위치 업데이트
   */
  private updateCollisionPosition(): void {
    if (this.collisionShape && this.gameObject) {
      const worldPos = this.gameObject.transform.position.clone();
      worldPos.add(this.collisionOffset);
      this.collisionShape.updatePosition(worldPos);
    }
  }

  /**
   * 충돌 영역 가져오기
   */
  public getCollisionShape(): CollisionShape | null {
    return this.collisionShape;
  }

  /**
   * 스프라이트가 화면에 보이는지 확인
   */
  public isVisibleOnScreen(camera: any): boolean {
    if (!this.image || !this.image.loaded) return false;
    
    // 간단한 화면 경계 체크
    const screenBounds = camera?.getScreenBounds?.() || { left: 0, top: 0, right: 800, bottom: 600 };
    
    return !(
      this.destRect.x + this.destRect.width < screenBounds.left ||
      this.destRect.x > screenBounds.right ||
      this.destRect.y + this.destRect.height < screenBounds.top ||
      this.destRect.y > screenBounds.bottom
    );
  }

  /**
   * 스프라이트 복사
   */
  public override clone(): Sprite {
    const sprite = new Sprite();
    
    if (this.image) {
      sprite.loadImage(this.image.src);
    }
    
    sprite.sourceRect = { ...this.sourceRect };
    sprite.destRect = { ...this.destRect };
    sprite.alpha = this.alpha;
    sprite.rotation = this.rotation;
    sprite.scale = this.scale.clone();
    sprite.flipX = this.flipX;
    sprite.flipY = this.flipY;
    sprite.collisionOffset = this.collisionOffset.clone();
    
    // 애니메이션 복사
    this.animations.forEach((anim, name) => {
      sprite.addAnimation(name, { ...anim, frames: [...anim.frames] });
    });
    
    // 충돌 영역 복사
    if (this.collisionShape) {
      const clonedShape = this.cloneCollisionShape(this.collisionShape);
      sprite.setCollisionShape(clonedShape);
    }
    
    return sprite;
  }

  /**
   * 충돌 영역 복사
   */
  private cloneCollisionShape(shape: CollisionShape): CollisionShape {
    if (shape.type === CollisionShapeType.AABB) {
      const aabb = shape as AABB;
      return new AABB(aabb.position.clone(), aabb.width, aabb.height);
    }
    
    // 기본적으로 AABB 반환
    return new AABB(shape.position.clone(), 32, 32);
  }

  /**
   * 컴포넌트 업데이트
   */
  protected override onUpdate(deltaTime: number): void {
    // 애니메이션 업데이트
    if (this.currentAnimation) {
      const animation = this.animations.get(this.currentAnimation);
      if (animation && animation.frames.length > 0 && this.currentFrame < animation.frames.length) {
        this.frameTimer += deltaTime * animation.speed;
        
        const currentFrameData = animation.frames[this.currentFrame];
        if (currentFrameData && this.frameTimer >= currentFrameData.duration) {
          this.frameTimer = 0;
          this.currentFrame++;
          
          if (this.currentFrame >= animation.frames.length) {
            if (animation.loop) {
              this.currentFrame = 0;
            } else {
              this.stopAnimation();
            }
          }
          
          // 현재 프레임으로 소스 사각형 업데이트
          if (this.currentFrame < animation.frames.length) {
            const frame = animation.frames[this.currentFrame];
            if (frame) {
              this.setSourceRect(frame.x, frame.y, frame.width, frame.height);
            }
          }
        }
      }
    }
    
    // 충돌 영역 위치 업데이트
    if (this.collisionShape && this.gameObject) {
      this.updateCollisionPosition();
    }
  }

  /**
   * 렌더링
   */
  public override onRender(renderer: any): void {
    if (!this.image || !this.image.loaded || !this.gameObject) return;
    
    const ctx = renderer?.getContext?.() || renderer;
    if (!ctx) return;
    
    // 변환 저장
    ctx.save();
    
    // 위치, 회전, 스케일 적용
    const transform = this.gameObject.transform;
    ctx.translate(transform.position.x, transform.position.y);
    ctx.rotate(transform.rotation + this.rotation);
    ctx.scale(this.scale.x * (this.flipX ? -1 : 1), this.scale.y * (this.flipY ? -1 : 1));
    
    // 투명도 적용
    ctx.globalAlpha = this.alpha;
    
    // 이미지 그리기
    if (this.image.element) {
      ctx.drawImage(
        this.image.element,
        this.sourceRect.x, this.sourceRect.y, this.sourceRect.width, this.sourceRect.height,
        -this.destRect.width * 0.5, -this.destRect.height * 0.5,
        this.destRect.width, this.destRect.height
      );
    }
    
    // 변환 복원
    ctx.restore();
    
    // 디버그 모드에서 충돌 영역 표시
    if (this.collisionShape && renderer?.debugMode) {
      this.drawCollisionShape(ctx);
    }
  }

  /**
   * 충돌 영역 디버그 그리기
   */
  private drawCollisionShape(ctx: CanvasRenderingContext2D): void {
    if (!this.collisionShape) return;
    
    ctx.save();
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    
    if (this.collisionShape.type === CollisionShapeType.AABB) {
      const aabb = this.collisionShape as AABB;
      const worldPos = aabb.position;
      
      ctx.strokeRect(
        worldPos.x - aabb.width * 0.5,
        worldPos.y - aabb.height * 0.5,
        aabb.width,
        aabb.height
      );
    }
    
    ctx.restore();
  }

  /**
   * 리소스 정리
   */
  public override onDestroy(): void {
    this.image = null;
    this.animations.clear();
    this.collisionShape = null;
  }
}
