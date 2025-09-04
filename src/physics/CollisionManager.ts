import { EventManager, EventType, IEvent } from '../core/EventManager';
import { Vector2 } from '../math/Vector2';

import { AABB, CollisionInfo, CollisionShape } from './CollisionShape';
import { SpatialHashGrid } from './SpatialHashGrid';

/**
 * 충돌 이벤트 데이터
 */
export interface CollisionEventData {
  shapeA: CollisionShape;
  shapeB: CollisionShape;
  collisionInfo: CollisionInfo;
  isNewCollision: boolean;
  isTrigger: boolean;
}

/**
 * 충돌 쌍 정보
 */
interface CollisionPair {
  shapeA: CollisionShape;
  shapeB: CollisionShape;
  lastCollisionFrame: number;
  collisionCount: number;
  lastCollisionTime: number;
}

/**
 * 충돌 레이어 설정
 */
export interface CollisionLayer {
  id: number;
  name: string;
  mask: number; // 다른 레이어와의 충돌 허용 여부
}

/**
 * 충돌 관리자 - 모든 충돌 감지를 관리하는 중앙 시스템
 */
export class CollisionManager {
  private static instance: CollisionManager;

  private spatialGrid: SpatialHashGrid;
  private eventManager: EventManager;
  private activeShapes: Map<string, CollisionShape> = new Map();
  private collisionPairs: Map<string, CollisionPair> = new Map();
  private frameCounter: number = 0;

  // 개선된 성능 최적화
  private updateQueue: Set<CollisionShape> = new Set();
  private dirtyShapes: Set<CollisionShape> = new Set();
  private collisionLayers: Map<number, CollisionLayer> = new Map();

  // 개선된 성능 통계
  private stats = {
    totalShapes: 0,
    broadPhaseChecks: 0,
    narrowPhaseChecks: 0,
    actualCollisions: 0,
    lastUpdateTime: 0,
    averageUpdateTime: 0,
    totalUpdateTime: 0,
    updateCount: 0,
    skippedUpdates: 0,
    spatialHashEfficiency: 0,
  };

  // 설정 옵션
  private options = {
    enableContinuousCollision: true,
    enablePredictiveCollision: true,
    maxCollisionIterations: 4,
    collisionTolerance: 0.001,
    enableSpatialOptimization: true,
    batchUpdateSize: 100,
  };

  private constructor() {
    this.spatialGrid = new SpatialHashGrid(64);
    this.eventManager = EventManager.getInstance();
    this.initializeDefaultLayers();
  }

  static getInstance(): CollisionManager {
    if (!CollisionManager.instance) {
      CollisionManager.instance = new CollisionManager();
    }
    return CollisionManager.instance;
  }

  /**
   * 기본 충돌 레이어 초기화
   */
  private initializeDefaultLayers(): void {
    // 기본 레이어 설정
    this.addCollisionLayer(0, 'Default', 0xffffffff);
    this.addCollisionLayer(1, 'Player', 0xffffffff);
    this.addCollisionLayer(2, 'Enemy', 0xffffffff);
    this.addCollisionLayer(3, 'Projectile', 0xffffffff);
    this.addCollisionLayer(4, 'Environment', 0xffffffff);
    this.addCollisionLayer(5, 'UI', 0x00000000); // UI는 충돌하지 않음
  }

  /**
   * 충돌 레이어 추가
   */
  addCollisionLayer(id: number, name: string, mask: number): void {
    this.collisionLayers.set(id, { id, name, mask });
  }

  /**
   * 충돌 형태를 시스템에 추가
   */
  addShape(shape: CollisionShape): void {
    const shapeId = this.getShapeId(shape);
    if (this.activeShapes.has(shapeId)) return;

    this.activeShapes.set(shapeId, shape);
    this.spatialGrid.add(shape);
    this.stats.totalShapes++;

    // 초기 위치를 공간 그리드에 등록
    this.updateShape(shape);
  }

  /**
   * 충돌 형태를 시스템에서 제거
   */
  removeShape(shape: CollisionShape): void {
    const shapeId = this.getShapeId(shape);
    if (!this.activeShapes.has(shapeId)) return;

    this.activeShapes.delete(shapeId);
    this.spatialGrid.remove(shape);
    this.stats.totalShapes--;

    // 관련된 충돌 쌍 제거
    this.removeCollisionPairsForShape(shape);

    // 업데이트 큐에서도 제거
    this.updateQueue.delete(shape);
    this.dirtyShapes.delete(shape);
  }

  /**
   * 충돌 형태 위치 업데이트
   */
  updateShape(shape: CollisionShape): void {
    const shapeId = this.getShapeId(shape);
    if (!this.activeShapes.has(shapeId)) return;

    // 더티 상태로 표시하여 다음 프레임에 업데이트
    this.dirtyShapes.add(shape);
    this.updateQueue.add(shape);
  }

  /**
   * 모든 충돌 검사 수행 (개선된 버전)
   */
  update(): void {
    const startTime = performance.now();

    this.frameCounter++;
    this.resetFrameStats();

    // 배치 업데이트로 성능 최적화
    this.processBatchUpdates();

    // 더티한 형태들만 업데이트
    this.updateDirtyShapes();

    // 모든 활성 형태에 대해 충돌 검사
    this.performCollisionDetection();

    // 이전 프레임 충돌 쌍 정리
    this.cleanupOldCollisionPairs();

    // 성능 통계 업데이트
    this.updatePerformanceStats(startTime);
  }

  /**
   * 배치 업데이트 처리
   */
  private processBatchUpdates(): void {
    if (this.updateQueue.size === 0) return;

    const batchSize = Math.min(
      this.options.batchUpdateSize,
      this.updateQueue.size
    );
    const batch = Array.from(this.updateQueue).slice(0, batchSize);

    for (const shape of batch) {
      this.spatialGrid.update(shape);
      this.updateQueue.delete(shape);
    }
  }

  /**
   * 더티한 형태들 업데이트
   */
  private updateDirtyShapes(): void {
    for (const shape of this.dirtyShapes) {
      this.spatialGrid.update(shape);
    }
    this.dirtyShapes.clear();
  }

  /**
   * 충돌 감지 수행
   */
  private performCollisionDetection(): void {
    const shapes = Array.from(this.activeShapes.values());

    // 공간 해시 그리드 효율성 계산
    const gridStats = this.spatialGrid.getStats();
    this.stats.spatialHashEfficiency =
      gridStats.activeCells / Math.max(gridStats.totalObjects, 1);

    for (const shape of shapes) {
      this.checkCollisionsForShape(shape);
    }
  }

  /**
   * 특정 형태에 대한 충돌 검사 (개선된 버전)
   */
  private checkCollisionsForShape(shape: CollisionShape): void {
    // 광역 검사 (Broad Phase) - 공간 해시 그리드 사용
    const potentialCollisions = this.spatialGrid.queryObject(shape);
    this.stats.broadPhaseChecks += potentialCollisions.length;

    // 예측적 충돌 검사 활성화 시 (velocity 속성이 있는 경우에만)
    if (this.options.enablePredictiveCollision && (shape as any).velocity) {
      this.checkPredictiveCollisions(shape, potentialCollisions);
    }

    for (const other of potentialCollisions) {
      // 자기 자신과의 충돌 방지
      if (shape === other) continue;

      // 레이어 마스크 검사
      if (!this.canCollide(shape, other)) continue;

      // 이미 검사한 쌍인지 확인 (중복 방지)
      const pairKey = this.getPairKey(shape, other);
      const existingPair = this.collisionPairs.get(pairKey);

      // 정밀 검사 (Narrow Phase)
      this.stats.narrowPhaseChecks++;
      const collisionInfo = shape.getCollisionInfo(other);

      if (collisionInfo.hasCollision) {
        this.stats.actualCollisions++;
        this.handleCollision(
          shape,
          other,
          collisionInfo,
          existingPair,
          pairKey
        );
      }
    }
  }

  /**
   * 예측적 충돌 검사
   */
  private checkPredictiveCollisions(
    shape: CollisionShape,
    potentialCollisions: CollisionShape[]
  ): void {
    const velocity = (shape as any).velocity;
    if (!velocity || velocity.magnitude() < 0.1) return;

    const predictionTime = 0.016; // 60fps 기준
    const predictedPosition = shape.position.add(
      velocity.clone().multiply(predictionTime)
    );

    for (const other of potentialCollisions) {
      if (this.canCollide(shape, other)) {
        // 예측 위치에서의 충돌 검사
        const originalPos = shape.position.clone();
        shape.updatePosition(predictedPosition);

        const collisionInfo = shape.getCollisionInfo(other);
        if (collisionInfo.hasCollision) {
          // 예측 충돌 이벤트 발생
          this.emitPredictiveCollisionEvent(shape, other, collisionInfo);
        }

        // 원래 위치로 복원
        shape.updatePosition(originalPos);
      }
    }
  }

  /**
   * 충돌 처리
   */
  private handleCollision(
    shapeA: CollisionShape,
    shapeB: CollisionShape,
    collisionInfo: CollisionInfo,
    existingPair: CollisionPair | undefined,
    pairKey: string
  ): void {
    // 새로운 충돌인지 확인
    const isNewCollision =
      !existingPair || existingPair.lastCollisionFrame < this.frameCounter - 1;

    // 충돌 쌍 정보 업데이트
    this.updateCollisionPair(pairKey, shapeA, shapeB);

    // 충돌 이벤트 발생
    this.emitCollisionEvent(shapeA, shapeB, collisionInfo, isNewCollision);

    // 물리적 반응 처리
    if (!shapeA.isTrigger && !shapeB.isTrigger && isNewCollision) {
      this.handleCollisionResponse(shapeA, shapeB, collisionInfo);
    }
  }

  /**
   * 충돌 쌍 정보 업데이트
   */
  private updateCollisionPair(
    pairKey: string,
    shapeA: CollisionShape,
    shapeB: CollisionShape
  ): void {
    const existingPair = this.collisionPairs.get(pairKey);

    this.collisionPairs.set(pairKey, {
      shapeA,
      shapeB,
      lastCollisionFrame: this.frameCounter,
      collisionCount: (existingPair?.collisionCount || 0) + 1,
      lastCollisionTime: performance.now(),
    });
  }

  /**
   * 충돌 이벤트 발생 (개선된 버전)
   */
  private emitCollisionEvent(
    shapeA: CollisionShape,
    shapeB: CollisionShape,
    collisionInfo: CollisionInfo,
    isNewCollision: boolean
  ): void {
    const eventData: CollisionEventData = {
      shapeA,
      shapeB,
      collisionInfo,
      isNewCollision,
      isTrigger: shapeA.isTrigger || shapeB.isTrigger,
    };

    const event: IEvent = {
      type: EventType.COLLISION,
      target: shapeA,
      data: eventData,
      timestamp: performance.now(),
    };

    this.eventManager.emitEvent(event);
  }

  /**
   * 예측 충돌 이벤트 발생
   */
  private emitPredictiveCollisionEvent(
    shapeA: CollisionShape,
    shapeB: CollisionShape,
    collisionInfo: CollisionInfo
  ): void {
    const eventData: CollisionEventData = {
      shapeA,
      shapeB,
      collisionInfo,
      isNewCollision: true,
      isTrigger: shapeA.isTrigger || shapeB.isTrigger,
    };

    const event: IEvent = {
      type: EventType.COLLISION,
      target: shapeA,
      data: { ...eventData, isPredictive: true },
      timestamp: performance.now(),
    };

    this.eventManager.emitEvent(event);
  }

  /**
   * 충돌 반응 처리 (개선된 버전)
   */
  private handleCollisionResponse(
    shapeA: CollisionShape,
    shapeB: CollisionShape,
    collisionInfo: CollisionInfo
  ): void {
    if (this.options.enableContinuousCollision) {
      this.handleContinuousCollisionResponse(shapeA, shapeB, collisionInfo);
    } else {
      this.handleSimpleCollisionResponse(shapeA, shapeB, collisionInfo);
    }
  }

  /**
   * 연속 충돌 반응 처리
   */
  private handleContinuousCollisionResponse(
    shapeA: CollisionShape,
    shapeB: CollisionShape,
    _collisionInfo: CollisionInfo
  ): void {
    let iterations = 0;
    const maxIterations = this.options.maxCollisionIterations;

    while (iterations < maxIterations) {
      const info = shapeA.getCollisionInfo(shapeB);

      if (
        !info.hasCollision ||
        info.penetrationDepth < this.options.collisionTolerance
      ) {
        break;
      }

      // 위치 보정
      const correction = info.normal
        .clone()
        .multiply(info.penetrationDepth * 0.5);

      shapeA.updatePosition(shapeA.position.subtract(correction));
      shapeB.updatePosition(shapeB.position.add(correction));

      iterations++;
    }

    // 공간 그리드 업데이트
    this.updateShape(shapeA);
    this.updateShape(shapeB);
  }

  /**
   * 단순 충돌 반응 처리
   */
  private handleSimpleCollisionResponse(
    shapeA: CollisionShape,
    shapeB: CollisionShape,
    collisionInfo: CollisionInfo
  ): void {
    const correction = collisionInfo.normal
      .clone()
      .multiply(collisionInfo.penetrationDepth * 0.5);

    shapeA.updatePosition(shapeA.position.subtract(correction));
    shapeB.updatePosition(shapeB.position.add(correction));

    // 공간 그리드 업데이트
    this.updateShape(shapeA);
    this.updateShape(shapeB);
  }

  /**
   * 충돌 가능성 검사
   */
  private canCollide(shapeA: CollisionShape, shapeB: CollisionShape): boolean {
    // 기본 충돌 가능성 검사
    if (!shapeA.canCollideWith(shapeB)) return false;

    // 레이어 마스크 검사
    const layerA = this.collisionLayers.get(shapeA.layer);
    const layerB = this.collisionLayers.get(shapeB.layer);

    if (layerA && layerB) {
      return (layerA.mask & (1 << layerB.id)) !== 0;
    }

    return true;
  }

  /**
   * 충돌 쌍 키 생성 (개선된 버전)
   */
  private getPairKey(shapeA: CollisionShape, shapeB: CollisionShape): string {
    const idA = this.getShapeId(shapeA);
    const idB = this.getShapeId(shapeB);
    return idA < idB ? `${idA}-${idB}` : `${idB}-${idA}`;
  }

  /**
   * 형태 ID 생성
   */
  private getShapeId(shape: CollisionShape): string {
    return (
      (shape as any).id ||
      (shape as any).gameObjectId ||
      `${shape.constructor.name}_${Math.random().toString(36).substr(2, 9)}`
    );
  }

  /**
   * 충돌 쌍 제거
   */
  private removeCollisionPairsForShape(shape: CollisionShape): void {
    const keysToRemove: string[] = [];

    for (const [key, pair] of this.collisionPairs) {
      if (pair.shapeA === shape || pair.shapeB === shape) {
        keysToRemove.push(key);
      }
    }

    for (const key of keysToRemove) {
      this.collisionPairs.delete(key);
    }
  }

  /**
   * 오래된 충돌 쌍 정리
   */
  private cleanupOldCollisionPairs(): void {
    const keysToRemove: string[] = [];
    const currentTime = performance.now();
    const maxAge = 5000; // 5초

    for (const [key, pair] of this.collisionPairs) {
      // 프레임 기반 정리
      if (pair.lastCollisionFrame < this.frameCounter - 3) {
        keysToRemove.push(key);
      }
      // 시간 기반 정리
      else if (currentTime - pair.lastCollisionTime > maxAge) {
        keysToRemove.push(key);
      }
    }

    for (const key of keysToRemove) {
      this.collisionPairs.delete(key);
    }
  }

  /**
   * 프레임 통계 리셋
   */
  private resetFrameStats(): void {
    this.stats.broadPhaseChecks = 0;
    this.stats.narrowPhaseChecks = 0;
    this.stats.actualCollisions = 0;
    this.stats.skippedUpdates = 0;
  }

  /**
   * 성능 통계 업데이트
   */
  private updatePerformanceStats(startTime: number): void {
    const endTime = performance.now();
    const updateTime = endTime - startTime;

    this.stats.lastUpdateTime = updateTime;
    this.stats.totalUpdateTime += updateTime;
    this.stats.updateCount++;
    this.stats.averageUpdateTime =
      this.stats.totalUpdateTime / this.stats.updateCount;
  }

  /**
   * 특정 점에서 충돌 검사 (개선된 버전)
   */
  queryPoint(position: Vector2, layer?: number): CollisionShape[] {
    const potentialShapes = this.spatialGrid.queryPoint(position);
    const result: CollisionShape[] = [];

    for (const shape of potentialShapes) {
      if (layer !== undefined && shape.layer !== layer) continue;

      if (
        (shape as any).containsPoint &&
        (shape as any).containsPoint(position)
      ) {
        result.push(shape);
      }
    }

    return result;
  }

  /**
   * 특정 영역에서 충돌 검사 (개선된 버전)
   */
  queryRegion(bounds: AABB, layer?: number): CollisionShape[] {
    const potentialShapes = this.spatialGrid.query(bounds);
    const result: CollisionShape[] = [];

    for (const shape of potentialShapes) {
      if (layer !== undefined && shape.layer !== layer) continue;

      if (bounds.intersects(shape)) {
        result.push(shape);
      }
    }

    return result;
  }

  /**
   * 레이캐스팅 (개선된 버전)
   */
  raycast(
    origin: Vector2,
    direction: Vector2,
    maxDistance: number = Infinity,
    layer?: number
  ): CollisionShape | null {
    const normalizedDir = direction.normalize();
    const stepSize = Math.min(this.spatialGrid['cellSize'] * 0.25, 8);
    let currentDistance = 0;

    while (currentDistance < maxDistance) {
      const currentPos = origin.add(
        normalizedDir.clone().multiply(currentDistance)
      );

      const hits = this.queryPoint(currentPos, layer);
      if (hits.length > 0) {
        return hits[0] || null;
      }

      currentDistance += stepSize;
    }

    return null;
  }

  /**
   * 다중 레이캐스팅
   */
  raycastAll(
    origin: Vector2,
    direction: Vector2,
    maxDistance: number = Infinity,
    layer?: number
  ): CollisionShape[] {
    const normalizedDir = direction.normalize();
    const stepSize = Math.min(this.spatialGrid['cellSize'] * 0.25, 8);
    let currentDistance = 0;
    const results: CollisionShape[] = [];
    const seenShapes = new Set<CollisionShape>();

    while (currentDistance < maxDistance) {
      const currentPos = origin.add(
        normalizedDir.clone().multiply(currentDistance)
      );

      const hits = this.queryPoint(currentPos, layer);
      for (const hit of hits) {
        if (!seenShapes.has(hit)) {
          results.push(hit);
          seenShapes.add(hit);
        }
      }

      currentDistance += stepSize;
    }

    return results;
  }

  /**
   * 성능 통계 얻기
   */
  getStats() {
    return {
      ...this.stats,
      spatialGridStats: this.spatialGrid.getStats(),
      activePairs: this.collisionPairs.size,
      updateQueueSize: this.updateQueue.size,
      dirtyShapesCount: this.dirtyShapes.size,
      collisionLayers: this.collisionLayers.size,
    };
  }

  /**
   * 통계 리셋
   */
  resetStats(): void {
    this.stats.broadPhaseChecks = 0;
    this.stats.narrowPhaseChecks = 0;
    this.stats.actualCollisions = 0;
    this.stats.totalUpdateTime = 0;
    this.stats.updateCount = 0;
    this.stats.averageUpdateTime = 0;
    this.stats.skippedUpdates = 0;
    this.stats.spatialHashEfficiency = 0;
    this.spatialGrid.resetStats();
  }

  /**
   * 시스템 정리
   */
  cleanup(): void {
    this.activeShapes.clear();
    this.collisionPairs.clear();
    this.updateQueue.clear();
    this.dirtyShapes.clear();
    this.spatialGrid.clear();
    this.stats.totalShapes = 0;
  }

  /**
   * 공간 그리드 셀 크기 조정
   */
  setSpatialGridCellSize(cellSize: number): void {
    this.spatialGrid.setCellSize(cellSize);
  }

  /**
   * 옵션 설정
   */
  setOption(key: keyof typeof this.options, value: any): void {
    if (key in this.options) {
      (this.options as any)[key] = value;
    }
  }

  /**
   * 옵션 얻기
   */
  getOption(key: keyof typeof this.options): any {
    return this.options[key];
  }

  /**
   * 디버그 정보 얻기
   */
  getDebugInfo() {
    return {
      collisionManager: {
        activeShapes: this.stats.totalShapes,
        activePairs: this.collisionPairs.size,
        frameCounter: this.frameCounter,
        updateQueueSize: this.updateQueue.size,
        dirtyShapesCount: this.dirtyShapes.size,
        ...this.stats,
      },
      spatialGrid: this.spatialGrid.getDebugInfo(),
      collisionLayers: Array.from(this.collisionLayers.values()),
      options: this.options,
    };
  }

  /**
   * 강제 충돌 검사 (디버깅용)
   */
  forceCollisionCheck(): void {
    this.update();
  }

  /**
   * 특정 형태의 충돌 쌍 정보 얻기
   */
  getCollisionPairsForShape(shape: CollisionShape): CollisionPair[] {
    const pairs: CollisionPair[] = [];

    for (const pair of this.collisionPairs.values()) {
      if (pair.shapeA === shape || pair.shapeB === shape) {
        pairs.push(pair);
      }
    }

    return pairs;
  }
}
