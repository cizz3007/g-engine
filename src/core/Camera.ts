import { Vector2 } from '../math/Vector2';

import { Component } from './Component';
import { Transform } from './Transform';

/**
 * 카메라 시스템
 * 게임 오브젝트의 이동을 따라가고 사용자의 시야를 담당
 * 줌, 회전, 흔들림 등의 기능 제공
 */
export class Camera extends Component {
  // 카메라 기본 속성
  public name: string = 'Camera';
  public position: Vector2;
  public zoom: number = 1.0;
  public rotation: number = 0; // 라디안
  public shakeIntensity: number = 0;
  public shakeDuration: number = 0;

  // 카메라 설정
  public viewportWidth: number = 800;
  public viewportHeight: number = 600;
  public minZoom: number = 0.1;
  public maxZoom: number = 5.0;

  // 타겟 추적
  private target: any = null;
  private targetOffset: Vector2 = new Vector2(0, 0);
  private followSpeed: number = 5.0;
  private followSmoothing: boolean = true;

  // 카메라 흔들림
  public shakeOffset: Vector2 = new Vector2(0, 0);
  private shakeTimer: number = 0;
  private shakeDecay: number = 0.95;

  // 카메라 경계
  private bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  } | null = null;

  // 카메라 제한
  private enableBounds: boolean = false;
  private enableZoom: boolean = true;
  private enableRotation: boolean = true;

  constructor() {
    super();
    this.position = new Vector2(0, 0);
  }

  /**
   * 컴포넌트 업데이트
   */
  protected onUpdate(deltaTime: number): void {
    // 타겟 추적 업데이트
    this.updateTargetFollow(deltaTime);

    // 카메라 흔들림 업데이트
    this.updateShake(deltaTime);

    // 카메라 경계 제한
    this.applyBounds();
  }

  /**
   * 타겟 추적 업데이트
   */
  private updateTargetFollow(deltaTime: number): void {
    if (!this.target) return;

    const targetTransform = this.target.getComponent(Transform);
    if (!targetTransform) return;

    const targetPosition = targetTransform.position;
    const desiredPosition = targetPosition.add(this.targetOffset);

    if (this.followSmoothing) {
      // 부드러운 추적
      const direction = desiredPosition.subtract(this.position);
      const distance = direction.magnitude();
      
      if (distance > 0.1) {
        const moveDistance = this.followSpeed * deltaTime;
        const moveRatio = Math.min(moveDistance / distance, 1.0);
        this.position = this.position.add(direction.multiplyScalar(moveRatio));
      }
    } else {
      // 즉시 추적
      this.position = desiredPosition.clone();
    }
  }

  /**
   * 카메라 흔들림 업데이트
   */
  private updateShake(deltaTime: number): void {
    if (this.shakeIntensity <= 0) {
      this.shakeOffset = new Vector2(0, 0);
      return;
    }

    this.shakeTimer += deltaTime;
    
    if (this.shakeTimer >= this.shakeDuration) {
      this.shakeIntensity = 0;
      this.shakeOffset = new Vector2(0, 0);
      return;
    }

    // 랜덤 흔들림 오프셋 생성
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * this.shakeIntensity;
    
    this.shakeOffset.x = Math.cos(angle) * distance;
    this.shakeOffset.y = Math.sin(angle) * distance;

    // 흔들림 감소
    this.shakeIntensity *= this.shakeDecay;
  }

  /**
   * 카메라 경계 적용
   */
  private applyBounds(): void {
    if (!this.enableBounds || !this.bounds) return;

    const halfWidth = this.viewportWidth / (2 * this.zoom);
    const halfHeight = this.viewportHeight / (2 * this.zoom);

    this.position.x = Math.max(
      this.bounds.minX + halfWidth,
      Math.min(this.bounds.maxX - halfWidth, this.position.x)
    );
    
    this.position.y = Math.max(
      this.bounds.minY + halfHeight,
      Math.min(this.bounds.maxY - halfHeight, this.position.y)
    );
  }

  /**
   * 타겟 설정
   */
  public setTarget(target: any, offset: Vector2 = new Vector2(0, 0)): void {
    this.target = target;
    this.targetOffset = offset.clone();
  }

  /**
   * 줌 설정
   */
  public setZoom(zoom: number): void {
    if (!this.enableZoom) return;
    this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, zoom));
  }

  /**
   * 줌 증가
   */
  public zoomIn(factor: number = 1.2): void {
    this.setZoom(this.zoom * factor);
  }

  /**
   * 줌 감소
   */
  public zoomOut(factor: number = 1.2): void {
    this.setZoom(this.zoom / factor);
  }

  /**
   * 회전 설정
   */
  public setRotation(rotation: number): void {
    if (!this.enableRotation) return;
    this.rotation = rotation;
  }

  /**
   * 회전 증가
   */
  public rotate(angle: number): void {
    this.setRotation(this.rotation + angle);
  }

  /**
   * 카메라 흔들림 시작
   */
  public startShake(intensity: number, duration: number): void {
    this.shakeIntensity = intensity;
    this.shakeDuration = duration;
    this.shakeTimer = 0;
  }

  /**
   * 카메라 흔들림 중지
   */
  public stopShake(): void {
    this.shakeIntensity = 0;
    this.shakeOffset = new Vector2(0, 0);
  }

  /**
   * 카메라 경계 설정
   */
  public setBounds(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number
  ): void {
    this.bounds = { minX, maxX, minY, maxY };
    this.enableBounds = true;
  }

  /**
   * 카메라 경계 제거
   */
  public clearBounds(): void {
    this.bounds = null;
    this.enableBounds = false;
  }

  /**
   * 월드 좌표를 화면 좌표로 변환
   */
  public worldToScreen(worldPos: Vector2): Vector2 {
    const screenCenter = new Vector2(this.viewportWidth / 2, this.viewportHeight / 2);
    
    // 위치 변환
    let screenPos = worldPos.subtract(this.position);
    
    // 회전 적용
    if (this.rotation !== 0) {
      const cos = Math.cos(-this.rotation);
      const sin = Math.sin(-this.rotation);
      const rotatedX = screenPos.x * cos - screenPos.y * sin;
      const rotatedY = screenPos.x * sin + screenPos.y * cos;
      screenPos = new Vector2(rotatedX, rotatedY);
    }
    
    // 줌 적용
    screenPos = screenPos.multiplyScalar(this.zoom);
    
    // 흔들림 적용
    screenPos = screenPos.add(this.shakeOffset);
    
    // 화면 중앙 기준으로 변환
    return screenPos.add(screenCenter);
  }

  /**
   * 화면 좌표를 월드 좌표로 변환
   */
  public screenToWorld(screenPos: Vector2): Vector2 {
    const screenCenter = new Vector2(this.viewportWidth / 2, this.viewportHeight / 2);
    
    // 화면 중앙 기준으로 변환
    let worldPos = screenPos.subtract(screenCenter);
    
    // 흔들림 제거
    worldPos = worldPos.subtract(this.shakeOffset);
    
    // 줌 제거
    worldPos = worldPos.divideScalar(this.zoom);
    
    // 회전 제거
    if (this.rotation !== 0) {
      const cos = Math.cos(this.rotation);
      const sin = Math.sin(this.rotation);
      const rotatedX = worldPos.x * cos - worldPos.y * sin;
      const rotatedY = worldPos.x * sin + worldPos.y * cos;
      worldPos = new Vector2(rotatedX, rotatedY);
    }
    
    // 위치 변환
    return worldPos.add(this.position);
  }

  /**
   * 카메라가 특정 영역을 볼 수 있는지 확인
   */
  public isAreaVisible(worldPos: Vector2, size: Vector2): boolean {
    const screenPos = this.worldToScreen(worldPos);
    const screenSize = size.multiplyScalar(this.zoom);
    
    return (
      screenPos.x + screenSize.x >= 0 &&
      screenPos.x <= this.viewportWidth &&
      screenPos.y + screenSize.y >= 0 &&
      screenPos.y <= this.viewportHeight
    );
  }

  /**
   * 카메라 설정 가져오기
   */
  public getSettings(): {
    position: Vector2;
    zoom: number;
    rotation: number;
    viewportWidth: number;
    viewportHeight: number;
    target: any;
    shakeIntensity: number;
  } {
    return {
      position: this.position.clone(),
      zoom: this.zoom,
      rotation: this.rotation,
      viewportWidth: this.viewportWidth,
      viewportHeight: this.viewportHeight,
      target: this.target,
      shakeIntensity: this.shakeIntensity
    };
  }

  /**
   * 카메라 설정 복원
   */
  public restoreSettings(settings: {
    position: Vector2;
    zoom: number;
    rotation: number;
    viewportWidth: number;
    viewportHeight: number;
    target: any;
    shakeIntensity: number;
  }): void {
    this.position = settings.position.clone();
    this.zoom = settings.zoom;
    this.rotation = settings.rotation;
    this.viewportWidth = settings.viewportWidth;
    this.viewportHeight = settings.viewportHeight;
    this.target = settings.target;
    this.shakeIntensity = settings.shakeIntensity;
  }

  /**
   * 카메라 리셋
   */
  public reset(): void {
    this.position = new Vector2(0, 0);
    this.zoom = 1.0;
    this.rotation = 0;
    this.shakeIntensity = 0;
    this.shakeOffset = new Vector2(0, 0);
    this.target = null;
    this.targetOffset = new Vector2(0, 0);
  }
}
