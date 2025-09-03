import { Vector2 } from '../math/Vector2';

import { Component } from './Component';

/**
 * Transform 컴포넌트
 * 게임 오브젝트의 위치, 회전, 크기를 관리
 * 부모-자식 관계를 통한 계층적 변환 지원
 */
export class Transform extends Component {
  // 기본 속성
  public position: Vector2;
  public rotation: number; // 라디안
  public scale: Vector2;

  // 부모-자식 관계
  private parent: Transform | null = null;
  private children: Transform[] = [];

  // 월드 변환 (캐시)
  private worldPosition: Vector2;
  private worldRotation: number;
  private worldScale: Vector2;

  // 변환 행렬 (캐시)
  private localMatrix: number[];
  private worldMatrix: number[];

  // 더티 플래그
  private isLocalDirty: boolean = true;
  private isWorldDirty: boolean = true;

  constructor() {
    super();

    // 기본값 초기화
    this.position = new Vector2(0, 0);
    this.rotation = 0;
    this.scale = new Vector2(1, 1);

    // 월드 변환 초기화
    this.worldPosition = new Vector2(0, 0);
    this.worldRotation = 0;
    this.worldScale = new Vector2(1, 1);

    // 변환 행렬 초기화
    this.localMatrix = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    this.worldMatrix = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  }

  /**
   * 컴포넌트 업데이트
   */
  protected onUpdate(_deltaTime: number): void {
    // 더티 상태 체크 및 업데이트
    if (this.isLocalDirty) {
      this.updateLocalMatrix();
      this.isLocalDirty = false;
      this.isWorldDirty = true;
    }

    if (this.isWorldDirty) {
      this.updateWorldMatrix();
      this.isWorldDirty = false;

      // 자식 Transform들도 더티로 설정
      for (const child of this.children) {
        child.markWorldDirty();
      }
    }
  }

  /**
   * 로컬 변환 행렬 업데이트
   */
  private updateLocalMatrix(): void {
    const cos = Math.cos(this.rotation);
    const sin = Math.sin(this.rotation);

    // 2D 변환 행렬 계산
    this.localMatrix[0] = cos * this.scale.x;
    this.localMatrix[1] = sin * this.scale.x;
    this.localMatrix[3] = -sin * this.scale.y;
    this.localMatrix[4] = cos * this.scale.y;
    this.localMatrix[6] = this.position.x;
    this.localMatrix[7] = this.position.y;
  }

  /**
   * 월드 변환 행렬 업데이트
   */
  private updateWorldMatrix(): void {
    if (this.parent) {
      // 부모가 있는 경우 부모의 월드 행렬과 곱하기
      this.multiplyMatrices(
        this.parent.worldMatrix,
        this.localMatrix,
        this.worldMatrix
      );

      // 월드 변환 추출 (안전한 배열 접근)
      this.worldPosition.x = this.worldMatrix[6] || 0;
      this.worldPosition.y = this.worldMatrix[7] || 0;
      this.worldRotation = Math.atan2(
        this.worldMatrix[1] || 0,
        this.worldMatrix[0] || 1
      );
      this.worldScale.x = Math.sqrt(
        (this.worldMatrix[0] || 0) * (this.worldMatrix[0] || 0) +
          (this.worldMatrix[1] || 0) * (this.worldMatrix[1] || 0)
      );
      this.worldScale.y = Math.sqrt(
        (this.worldMatrix[3] || 0) * (this.worldMatrix[3] || 0) +
          (this.worldMatrix[4] || 0) * (this.worldMatrix[4] || 0)
      );
    } else {
      // 부모가 없는 경우 로컬 변환을 그대로 사용
      this.worldMatrix = [...this.localMatrix];
      this.worldPosition.copyFrom(this.position);
      this.worldRotation = this.rotation;
      this.worldScale.copyFrom(this.scale);
    }
  }

  /**
   * 행렬 곱셈 (3x3)
   */
  private multiplyMatrices(a: number[], b: number[], result: number[]): void {
    result[0] =
      (a[0] || 0) * (b[0] || 0) +
      (a[1] || 0) * (b[3] || 0) +
      (a[2] || 0) * (b[6] || 0);
    result[1] =
      (a[0] || 0) * (b[1] || 0) +
      (a[1] || 0) * (b[4] || 0) +
      (a[2] || 0) * (b[7] || 0);
    result[2] =
      (a[0] || 0) * (b[2] || 0) +
      (a[1] || 0) * (b[5] || 0) +
      (a[2] || 0) * (b[8] || 0);
    result[3] =
      (a[3] || 0) * (b[0] || 0) +
      (a[4] || 0) * (b[3] || 0) +
      (a[5] || 0) * (b[6] || 0);
    result[4] =
      (a[3] || 0) * (b[1] || 0) +
      (a[4] || 0) * (b[4] || 0) +
      (a[5] || 0) * (b[7] || 0);
    result[5] =
      (a[3] || 0) * (b[2] || 0) +
      (a[4] || 0) * (b[5] || 0) +
      (a[5] || 0) * (b[8] || 0);
    result[6] =
      (a[6] || 0) * (b[0] || 0) +
      (a[7] || 0) * (b[3] || 0) +
      (a[8] || 0) * (b[6] || 0);
    result[7] =
      (a[6] || 0) * (b[1] || 0) +
      (a[7] || 0) * (b[4] || 0) +
      (a[8] || 0) * (b[7] || 0);
    result[8] =
      (a[6] || 0) * (b[2] || 0) +
      (a[7] || 0) * (b[5] || 0) +
      (a[8] || 0) * (b[8] || 0);
  }

  // 위치 관련 메서드들
  public setPosition(x: number, y: number): Transform {
    this.position.set(x, y);
    this.markLocalDirty();
    return this;
  }

  public setPositionX(x: number): Transform {
    this.position.x = x;
    this.markLocalDirty();
    return this;
  }

  public setPositionY(y: number): Transform {
    this.position.y = y;
    this.markLocalDirty();
    return this;
  }

  public translate(x: number, y: number): Transform {
    this.position = this.position.add(new Vector2(x, y));
    this.markLocalDirty();
    return this;
  }

  public translateX(x: number): Transform {
    this.position.x += x;
    this.markLocalDirty();
    return this;
  }

  public translateY(y: number): Transform {
    this.position.y += y;
    this.markLocalDirty();
    return this;
  }

  // 회전 관련 메서드들
  public setRotation(rotation: number): Transform {
    this.rotation = rotation;
    this.markLocalDirty();
    return this;
  }

  public rotate(angle: number): Transform {
    this.rotation += angle;
    this.markLocalDirty();
    return this;
  }

  public lookAt(target: Vector2): Transform {
    const direction = target.subtract(this.position);
    this.rotation = direction.angle();
    this.markLocalDirty();
    return this;
  }

  // 크기 관련 메서드들
  public setScale(x: number, y: number): Transform {
    this.scale.set(x, y);
    this.markLocalDirty();
    return this;
  }

  public setScaleX(x: number): Transform {
    this.scale.x = x;
    this.markLocalDirty();
    return this;
  }

  public setScaleY(y: number): Transform {
    this.scale.y = y;
    this.markLocalDirty();
    return this;
  }

  public scaleBy(factor: number): Transform {
    this.scale = this.scale.multiply(factor);
    this.markLocalDirty();
    return this;
  }

  public scaleByXY(x: number, y: number): Transform {
    this.scale = new Vector2(this.scale.x * x, this.scale.y * y);
    this.markLocalDirty();
    return this;
  }

  // 부모-자식 관계 관리
  public setParent(parent: Transform | null): void {
    if (this.parent === parent) return;

    // 기존 부모에서 제거
    if (this.parent) {
      const index = this.parent.children.indexOf(this);
      if (index > -1) {
        this.parent.children.splice(index, 1);
      }
    }

    this.parent = parent;

    // 새 부모에 추가
    if (parent) {
      parent.children.push(this);
    }

    this.markWorldDirty();
  }

  public override getParent(): Transform | null {
    return this.parent;
  }

  public override getChildren(): Transform[] {
    return [...this.children];
  }

  public getRoot(): Transform {
    let root = this as Transform;
    while (root.parent) {
      root = root.parent;
    }
    return root;
  }

  // 월드 변환 가져오기
  public getWorldPosition(): Vector2 {
    if (this.isWorldDirty) {
      this.updateWorldMatrix();
    }
    return this.worldPosition;
  }

  public getWorldRotation(): number {
    if (this.isWorldDirty) {
      this.updateWorldMatrix();
    }
    return this.worldRotation;
  }

  public getWorldScale(): Vector2 {
    if (this.isWorldDirty) {
      this.updateWorldMatrix();
    }
    return this.worldScale;
  }

  public getWorldMatrix(): number[] {
    if (this.isWorldDirty) {
      this.updateWorldMatrix();
    }
    return [...this.worldMatrix];
  }

  // 로컬 변환 가져오기
  public getLocalPosition(): Vector2 {
    return this.position;
  }

  public getLocalRotation(): number {
    return this.rotation;
  }

  public getLocalScale(): Vector2 {
    return this.scale;
  }

  public getLocalMatrix(): number[] {
    if (this.isLocalDirty) {
      this.updateLocalMatrix();
    }
    return [...this.localMatrix];
  }

  // 더티 플래그 관리
  public markLocalDirty(): void {
    this.isLocalDirty = true;
    this.isWorldDirty = true;
  }

  public markWorldDirty(): void {
    this.isWorldDirty = true;
  }

  // 변환 유틸리티
  public transformPoint(point: Vector2): Vector2 {
    if (this.isWorldDirty) {
      this.updateWorldMatrix();
    }

    const result = new Vector2();
    result.x =
      (this.worldMatrix[0] || 0) * point.x +
      (this.worldMatrix[3] || 0) * point.y +
      (this.worldMatrix[6] || 0);
    result.y =
      (this.worldMatrix[1] || 0) * point.x +
      (this.worldMatrix[4] || 0) * point.y +
      (this.worldMatrix[7] || 0);

    return result;
  }

  public transformDirection(direction: Vector2): Vector2 {
    if (this.isWorldDirty) {
      this.updateWorldMatrix();
    }

    const result = new Vector2();
    result.x =
      (this.worldMatrix[0] || 0) * direction.x +
      (this.worldMatrix[3] || 0) * direction.y;
    result.y =
      (this.worldMatrix[1] || 0) * direction.x +
      (this.worldMatrix[4] || 0) * direction.y;

    return result.normalize();
  }

  public inverseTransformPoint(point: Vector2): Vector2 {
    if (this.isWorldDirty) {
      this.updateWorldMatrix();
    }

    // 역행렬 계산 (간단한 2D 변환의 경우)
    const det =
      (this.worldMatrix[0] || 0) * (this.worldMatrix[4] || 0) -
      (this.worldMatrix[1] || 0) * (this.worldMatrix[3] || 0);
    if (Math.abs(det) < 0.0001) {
      return point.clone(); // 역변환 불가능
    }

    const invDet = 1 / det;
    const result = new Vector2();

    result.x =
      ((this.worldMatrix[4] || 0) * (point.x - (this.worldMatrix[6] || 0)) -
        (this.worldMatrix[3] || 0) * (point.y - (this.worldMatrix[7] || 0))) *
      invDet;
    result.y =
      (-(this.worldMatrix[1] || 0) * (point.x - (this.worldMatrix[6] || 0)) +
        (this.worldMatrix[0] || 0) * (point.y - (this.worldMatrix[7] || 0))) *
      invDet;

    return result;
  }

  // 업데이트 간격 설정 (제거됨 - Component에서 관리)

  // 객체 풀링 지원
  public override initializeForPool(): void {
    if (super.initializeForPool) {
      super.initializeForPool();
    }
    this.position.set(0, 0);
    this.rotation = 0;
    this.scale.set(1, 1);
    this.parent = null;
    this.children = [];
    this.isLocalDirty = true;
    this.isWorldDirty = true;
  }

  public override activateFromPool(): void {
    if (super.activateFromPool) {
      super.activateFromPool();
    }
    this.markLocalDirty();
  }

  // 디버그 정보
  public override debugInfo(): string {
    return `${super.debugInfo()}
  Position: (${this.position.x.toFixed(2)}, ${this.position.y.toFixed(2)})
  Rotation: ${((this.rotation * 180) / Math.PI).toFixed(2)}°
  Scale: (${this.scale.x.toFixed(2)}, ${this.scale.y.toFixed(2)})
  Parent: ${this.parent ? 'Yes' : 'No'}
  Children: ${this.children.length}
  Local Dirty: ${this.isLocalDirty}
  World Dirty: ${this.isWorldDirty}`;
  }
}
