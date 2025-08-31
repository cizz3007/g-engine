import { Camera } from './Camera';
import { Vector2 } from '../math/Vector2';
import { EventManager } from './EventManager';

/**
 * 카메라 매니저
 * 여러 카메라를 관리하고 전환할 수 있는 시스템
 */
export class CameraManager {
  private cameras: Map<string, Camera> = new Map();
  private activeCamera: Camera | null = null;
  private defaultCamera: Camera | null = null;
  private eventManager: EventManager;

  // 카메라 전환 설정
  private transitionDuration: number = 0.5;
  private isTransitioning: boolean = false;
  private transitionTimer: number = 0;
  private transitionFrom: Camera | null = null;
  private transitionTo: Camera | null = null;

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager;
    this.setupEventListeners();
  }

  /**
   * 이벤트 리스너 설정
   */
  private setupEventListeners(): void {
    this.eventManager.on('camera:shake', (data: { intensity: number; duration: number }) => {
      if (this.activeCamera) {
        this.activeCamera.startShake(data.intensity, data.duration);
      }
    });

    this.eventManager.on('camera:zoom', (data: { zoom: number }) => {
      if (this.activeCamera) {
        this.activeCamera.setZoom(data.zoom);
      }
    });

    this.eventManager.on('camera:rotate', (data: { angle: number }) => {
      if (this.activeCamera) {
        this.activeCamera.rotate(data.angle);
      }
    });
  }

  /**
   * 카메라 추가
   */
  public addCamera(name: string, camera: Camera): void {
    this.cameras.set(name, camera);
    
    // 첫 번째 카메라를 기본 카메라로 설정
    if (!this.defaultCamera) {
      this.defaultCamera = camera;
    }
    
    // 활성 카메라가 없으면 첫 번째 카메라를 활성화
    if (!this.activeCamera) {
      this.setActiveCamera(name);
    }
  }

  /**
   * 카메라 제거
   */
  public removeCamera(name: string): boolean {
    const camera = this.cameras.get(name);
    if (!camera) return false;

    // 활성 카메라를 제거하려는 경우
    if (this.activeCamera === camera) {
      this.activeCamera = null;
    }

    // 기본 카메라를 제거하려는 경우
    if (this.defaultCamera === camera) {
      this.defaultCamera = null;
    }

    this.cameras.delete(name);
    return true;
  }

  /**
   * 카메라 가져오기
   */
  public getCamera(name: string): Camera | null {
    return this.cameras.get(name) || null;
  }

  /**
   * 활성 카메라 설정
   */
  public setActiveCamera(name: string): boolean {
    const camera = this.cameras.get(name);
    if (!camera) return false;

    // 이전 활성 카메라 저장
    const previousCamera = this.activeCamera;
    
    // 새 활성 카메라 설정
    this.activeCamera = camera;
    
    // 이벤트 발생
    this.eventManager.emit('camera:changed', {
      previous: previousCamera?.name || null,
      current: name
    });

    return true;
  }

  /**
   * 활성 카메라 가져오기
   */
  public getActiveCamera(): Camera | null {
    return this.activeCamera;
  }

  /**
   * 카메라 전환 (부드러운 전환)
   */
  public transitionToCamera(name: string, duration: number = 0.5): boolean {
    const targetCamera = this.cameras.get(name);
    if (!targetCamera || this.isTransitioning) return false;

    this.transitionFrom = this.activeCamera;
    this.transitionTo = targetCamera;
    this.transitionDuration = duration;
    this.transitionTimer = 0;
    this.isTransitioning = true;

    return true;
  }

  /**
   * 카메라 전환 업데이트
   */
  public updateTransition(deltaTime: number): void {
    if (!this.isTransitioning || !this.transitionFrom || !this.transitionTo) return;

    this.transitionTimer += deltaTime;
    const progress = Math.min(this.transitionTimer / this.transitionDuration, 1.0);
    
    // 이징 함수 (부드러운 전환)
    const easeProgress = this.easeInOutCubic(progress);
    
    // 카메라 속성 보간
    this.interpolateCameraProperties(
      this.transitionFrom,
      this.transitionTo,
      easeProgress
    );

    // 전환 완료
    if (progress >= 1.0) {
      this.completeTransition();
    }
  }

  /**
   * 카메라 속성 보간
   */
  private interpolateCameraProperties(
    from: Camera,
    to: Camera,
    progress: number
  ): void {
    // 위치 보간
    const interpolatedPosition = Vector2.lerp(
      from.position,
      to.position,
      progress
    );
    
    // 줌 보간
    const interpolatedZoom = from.zoom + (to.zoom - from.zoom) * progress;
    
    // 회전 보간
    const interpolatedRotation = from.rotation + (to.rotation - from.rotation) * progress;

    // 보간된 값 적용
    from.position = interpolatedPosition;
    from.setZoom(interpolatedZoom);
    from.setRotation(interpolatedRotation);
  }

  /**
   * 전환 완료
   */
  private completeTransition(): void {
    if (!this.transitionTo) return;

    // 활성 카메라 변경
    this.activeCamera = this.transitionTo;
    
    // 전환 상태 초기화
    this.isTransitioning = false;
    this.transitionFrom = null;
    this.transitionTo = null;
    this.transitionTimer = 0;

    // 이벤트 발생
    this.eventManager.emit('camera:transition:completed', {
      camera: this.activeCamera
    });
  }

  /**
   * 이징 함수 (부드러운 전환)
   */
  private easeInOutCubic(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /**
   * 모든 카메라에 동일한 효과 적용
   */
  public applyToAllCameras(operation: (camera: Camera) => void): void {
    for (const camera of this.cameras.values()) {
      operation(camera);
    }
  }

  /**
   * 카메라 흔들림 (모든 카메라)
   */
  public shakeAll(intensity: number, duration: number): void {
    this.applyToAllCameras(camera => {
      camera.startShake(intensity, duration);
    });
  }

  /**
   * 카메라 줌 (모든 카메라)
   */
  public zoomAll(zoom: number): void {
    this.applyToAllCameras(camera => {
      camera.setZoom(zoom);
    });
  }

  /**
   * 카메라 회전 (모든 카메라)
   */
  public rotateAll(angle: number): void {
    this.applyToAllCameras(camera => {
      camera.rotate(angle);
    });
  }

  /**
   * 카메라 리셋 (모든 카메라)
   */
  public resetAll(): void {
    this.applyToAllCameras(camera => {
      camera.reset();
    });
  }

  /**
   * 카메라 목록 가져오기
   */
  public getCameraList(): string[] {
    return Array.from(this.cameras.keys());
  }

  /**
   * 카메라 개수 가져오기
   */
  public getCameraCount(): number {
    return this.cameras.size;
  }

  /**
   * 카메라가 존재하는지 확인
   */
  public hasCamera(name: string): boolean {
    return this.cameras.has(name);
  }

  /**
   * 활성 카메라 이름 가져오기
   */
  public getActiveCameraName(): string | null {
    if (!this.activeCamera) return null;
    
    for (const [name, camera] of this.cameras.entries()) {
      if (camera === this.activeCamera) {
        return name;
      }
    }
    
    return null;
  }

  /**
   * 카메라 매니저 상태 가져오기
   */
  public getStatus(): {
    cameraCount: number;
    activeCamera: string | null;
    isTransitioning: boolean;
    transitionProgress: number;
  } {
    return {
      cameraCount: this.cameras.size,
      activeCamera: this.getActiveCameraName(),
      isTransitioning: this.isTransitioning,
      transitionProgress: this.isTransitioning ? this.transitionTimer / this.transitionDuration : 0
    };
  }

  /**
   * 카메라 매니저 정리
   */
  public cleanup(): void {
    this.cameras.clear();
    this.activeCamera = null;
    this.defaultCamera = null;
    this.isTransitioning = false;
    this.transitionFrom = null;
    this.transitionTo = null;
    this.transitionTimer = 0;
  }
}
