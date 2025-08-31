import { Camera } from './Camera';

/**
 * 렌더링 시스템
 * 게임 오브젝트의 시각적 표현을 담당
 * GameMaker의 drawing system을 참고하여 설계
 */
export class Renderer {
  private canvas: HTMLCanvasElement | null = null;
  private context: CanvasRenderingContext2D | null = null;
  private isInitialized: boolean = false;

  // 렌더링 설정
  private backgroundColor: string = '#000000';

  // 성능 최적화
  private renderStats: {
    drawCalls: number;
    triangles: number;
    vertices: number;
    lastFrameTime: number;
  } = {
    drawCalls: 0,
    triangles: 0,
    vertices: 0,
    lastFrameTime: 0,
  };

  // 카메라 시스템
  private activeCamera: Camera | null = null;

  constructor() {
    // 기본 구현
  }

  /**
   * 캔버스 초기화
   */
  public initialize(canvas: HTMLCanvasElement): boolean {
    try {
      this.canvas = canvas;
      this.context = canvas.getContext('2d');

      if (!this.context) {
        console.error('Failed to get 2D context');
        return false;
      }

      // 기본 렌더링 설정
      this.context.imageSmoothingEnabled = true;
      this.context.imageSmoothingQuality = 'high';

      this.isInitialized = true;
      console.log('🎨 Renderer initialized successfully');
      return true;
    } catch (error) {
      console.error('Renderer initialization failed:', error);
      return false;
    }
  }

  /**
   * 프레임 렌더링 시작
   */
  public beginFrame(): void {
    if (!this.isInitialized || !this.context) return;

    // 렌더링 통계 초기화
    this.renderStats.drawCalls = 0;
    this.renderStats.triangles = 0;
    this.renderStats.vertices = 0;

    // 배경색으로 캔버스 클리어
    this.context.fillStyle = this.backgroundColor;
    this.context.fillRect(0, 0, this.canvas!.width, this.canvas!.height);

    // 카메라 변환 적용
    if (this.activeCamera) {
      this.applyCameraTransform();
    }
  }

  /**
   * 프레임 렌더링 완료
   */
  public endFrame(): void {
    if (!this.isInitialized) return;

    // 카메라 변환 복원
    if (this.activeCamera) {
      this.restoreCameraTransform();
    }

    // 렌더링 통계 업데이트
    this.renderStats.lastFrameTime = performance.now();
  }

  /**
   * 활성 카메라 설정
   */
  public setActiveCamera(camera: Camera | null): void {
    this.activeCamera = camera;
  }

  /**
   * 활성 카메라 가져오기
   */
  public getActiveCamera(): Camera | null {
    return this.activeCamera;
  }

  /**
   * 카메라 변환 적용
   */
  private applyCameraTransform(): void {
    if (!this.context || !this.activeCamera) return;

    const canvas = this.canvas!;
    const camera = this.activeCamera;

    // 캔버스 중앙을 기준으로 변환
    this.context.translate(canvas.width / 2, canvas.height / 2);
    
    // 카메라 줌 적용
    this.context.scale(camera.zoom, camera.zoom);
    
    // 카메라 회전 적용
    this.context.rotate(camera.rotation);
    
    // 카메라 위치 적용 (반대 방향으로)
    this.context.translate(-camera.position.x, -camera.position.y);
    
    // 카메라 흔들림 적용
    if (camera.shakeIntensity > 0) {
      this.context.translate(camera.shakeOffset.x, camera.shakeOffset.y);
    }
  }

  /**
   * 카메라 변환 복원
   */
  private restoreCameraTransform(): void {
    if (!this.context || !this.activeCamera) return;

    const canvas = this.canvas!;
    const camera = this.activeCamera;

    // 카메라 흔들림 복원
    if (camera.shakeIntensity > 0) {
      this.context.translate(-camera.shakeOffset.x, -camera.shakeOffset.y);
    }
    
    // 카메라 위치 복원
    this.context.translate(camera.position.x, camera.position.y);
    
    // 카메라 회전 복원
    this.context.rotate(-camera.rotation);
    
    // 카메라 줌 복원
    this.context.scale(1 / camera.zoom, 1 / camera.zoom);
    
    // 캔버스 중앙 기준 복원
    this.context.translate(-canvas.width / 2, -canvas.height / 2);
  }

  /**
   * UI 렌더링
   */
  public renderUI(): void {
    if (!this.isInitialized || !this.context) return;

    // UI 요소 렌더링 (예: FPS 표시, 디버그 정보 등)
    this.renderDebugInfo();
  }

  /**
   * 디버그 정보 렌더링
   */
  private renderDebugInfo(): void {
    if (!this.context) return;

    this.context.fillStyle = '#ffffff';
    this.context.font = '12px monospace';
    this.context.textBaseline = 'top';

    const debugInfo = [
      `Draw Calls: ${this.renderStats.drawCalls}`,
      `Triangles: ${this.renderStats.triangles}`,
      `Vertices: ${this.renderStats.vertices}`,
    ];

    let y = 10;
    for (const info of debugInfo) {
      this.context.fillText(info, 10, y);
      y += 15;
    }
  }

  /**
   * 2D 스프라이트 렌더링
   */
  public drawSprite(
    image: HTMLImageElement | HTMLCanvasElement,
    x: number,
    y: number,
    options: DrawSpriteOptions = {}
  ): void {
    if (!this.isInitialized || !this.context) return;

    try {
      const {
        width = image.width,
        height = image.height,
        rotation = 0,
        scaleX = 1,
        scaleY = 1,
        alpha = 1,
        blendMode = 'source-over',
      } = options;

      // 컨텍스트 상태 저장
      this.context.save();

      // 변환 적용
      this.context.translate(x, y);
      this.context.rotate(rotation);
      this.context.scale(scaleX, scaleY);

      // 투명도 설정
      this.context.globalAlpha = alpha;

      // 블렌드 모드 설정
      this.context.globalCompositeOperation =
        blendMode as GlobalCompositeOperation;

      // 스프라이트 그리기
      this.context.drawImage(image, -width / 2, -height / 2, width, height);

      // 컨텍스트 상태 복원
      this.context.restore();

      // 렌더링 통계 업데이트
      this.renderStats.drawCalls++;
      this.renderStats.triangles += 2; // 2D 스프라이트는 2개 삼각형
      this.renderStats.vertices += 4;
    } catch (error) {
      console.error('Failed to draw sprite:', error);
    }
  }

  /**
   * 텍스트 렌더링
   */
  public drawText(
    text: string,
    x: number,
    y: number,
    options: DrawTextOptions = {}
  ): void {
    if (!this.isInitialized || !this.context) return;

    try {
      const {
        font = '16px Arial',
        color = '#ffffff',
        alignment = 'left',
        maxWidth,
      } = options;

      // 컨텍스트 상태 저장
      this.context.save();

      // 텍스트 스타일 설정
      this.context.font = font;
      this.context.fillStyle = color;
      this.context.textAlign = alignment as CanvasTextAlign;
      this.context.textBaseline = 'top';

      // 텍스트 그리기
      if (maxWidth) {
        this.context.fillText(text, x, y, maxWidth);
      } else {
        this.context.fillText(text, x, y);
      }

      // 컨텍스트 상태 복원
      this.context.restore();

      // 렌더링 통계 업데이트
      this.renderStats.drawCalls++;
    } catch (error) {
      console.error('Failed to draw text:', error);
    }
  }

  /**
   * 도형 렌더링
   */
  public drawRectangle(
    x: number,
    y: number,
    width: number,
    height: number,
    options: DrawShapeOptions = {}
  ): void {
    if (!this.isInitialized || !this.context) return;

    try {
      const {
        fillColor,
        strokeColor,
        strokeWidth = 1,
        rotation = 0,
        alpha = 1,
      } = options;

      // 컨텍스트 상태 저장
      this.context.save();

      // 변환 적용
      this.context.translate(x + width / 2, y + height / 2);
      this.context.rotate(rotation);

      // 투명도 설정
      this.context.globalAlpha = alpha;

      // 사각형 그리기
      if (fillColor) {
        this.context.fillStyle = fillColor;
        this.context.fillRect(-width / 2, -height / 2, width, height);
      }

      if (strokeColor && strokeWidth > 0) {
        this.context.strokeStyle = strokeColor;
        this.context.lineWidth = strokeWidth;
        this.context.strokeRect(-width / 2, -height / 2, width, height);
      }

      // 컨텍스트 상태 복원
      this.context.restore();

      // 렌더링 통계 업데이트
      this.renderStats.drawCalls++;
      this.renderStats.triangles += 2;
      this.renderStats.vertices += 4;
    } catch (error) {
      console.error('Failed to draw rectangle:', error);
    }
  }

  /**
   * 원 렌더링
   */
  public drawCircle(
    x: number,
    y: number,
    radius: number,
    options: DrawShapeOptions = {}
  ): void {
    if (!this.isInitialized || !this.context) return;

    try {
      const { fillColor, strokeColor, strokeWidth = 1, alpha = 1 } = options;

      // 컨텍스트 상태 저장
      this.context.save();

      // 투명도 설정
      this.context.globalAlpha = alpha;

      // 원 경로 생성
      this.context.beginPath();
      this.context.arc(x, y, radius, 0, 2 * Math.PI);

      // 원 그리기
      if (fillColor) {
        this.context.fillStyle = fillColor;
        this.context.fill();
      }

      if (strokeColor && strokeWidth > 0) {
        this.context.strokeStyle = strokeColor;
        this.context.lineWidth = strokeWidth;
        this.context.stroke();
      }

      // 컨텍스트 상태 복원
      this.context.restore();

      // 렌더링 통계 업데이트
      this.renderStats.drawCalls++;
      this.renderStats.triangles += 8; // 원은 여러 삼각형으로 근사
      this.renderStats.vertices += 16;
    } catch (error) {
      console.error('Failed to draw circle:', error);
    }
  }

  /**
   * 선 렌더링
   */
  public drawLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    options: DrawLineOptions = {}
  ): void {
    if (!this.isInitialized || !this.context) return;

    try {
      const { color = '#ffffff', width = 1, alpha = 1 } = options;

      // 컨텍스트 상태 저장
      this.context.save();

      // 선 스타일 설정
      this.context.strokeStyle = color;
      this.context.lineWidth = width;
      this.context.globalAlpha = alpha;

      // 선 그리기
      this.context.beginPath();
      this.context.moveTo(x1, y1);
      this.context.lineTo(x2, y2);
      this.context.stroke();

      // 컨텍스트 상태 복원
      this.context.restore();

      // 렌더링 통계 업데이트
      this.renderStats.drawCalls++;
    } catch (error) {
      console.error('Failed to draw line:', error);
    }
  }

  /**
   * 캔버스 크기 설정
   */
  public setCanvasSize(width: number, height: number): void {
    if (!this.canvas) return;

    this.canvas.width = width;
    this.canvas.height = height;

    // 배경색 다시 그리기
    if (this.context) {
      this.context.fillStyle = this.backgroundColor;
      this.context.fillRect(0, 0, width, height);
    }
  }

  /**
   * 배경색 설정
   */
  public setBackgroundColor(color: string): void {
    this.backgroundColor = color;
    // 배경색 설정됨
  }

  /**
   * 렌더링 통계 가져오기
   */
  public getRenderStats(): any {
    return { ...this.renderStats };
  }

  /**
   * 캔버스 가져오기
   */
  public getCanvas(): HTMLCanvasElement | null {
    return this.canvas;
  }

  /**
   * 렌더링 컨텍스트 가져오기
   */
  public getContext(): CanvasRenderingContext2D | null {
    return this.context;
  }

  /**
   * 초기화 상태 확인
   */
  public isRendererInitialized(): boolean {
    return this.isInitialized;
  }
}

// 렌더링 옵션 인터페이스들
interface DrawSpriteOptions {
  width?: number;
  height?: number;
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
  alpha?: number;
  blendMode?: string;
}

interface DrawTextOptions {
  font?: string;
  color?: string;
  alignment?: string;
  maxWidth?: number;
}

interface DrawShapeOptions {
  fillColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  rotation?: number;
  alpha?: number;
}

interface DrawLineOptions {
  color?: string;
  width?: number;
  alpha?: number;
}
