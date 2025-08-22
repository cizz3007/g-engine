import { EventManager, EventType, IEvent } from '../core/EventManager';
import { Vector2 } from '../math/Vector2';

import { CollisionShape, CollisionInfo, AABB, Circle } from './CollisionShape';
import { SpatialHashGrid } from './SpatialHashGrid';

/**
 * 충돌 이벤트 데이터
 */
export interface CollisionEventData {
  shapeA: CollisionShape;
  shapeB: CollisionShape;
  collisionInfo: CollisionInfo;
}

/**
 * 충돌 쌍 정보
 */
interface CollisionPair {
  shapeA: CollisionShape;
  shapeB: CollisionShape;
  lastCollisionFrame: number;
}

/**
 * 충돌 관리자 - 모든 충돌 감지를 관리하는 중앙 시스템
 */
export class CollisionManager {
  private static instance: CollisionManager;

  private spatialGrid: SpatialHashGrid;
  private eventManager: EventManager;
  private activeShapes: Set<CollisionShape> = new Set();
  private collisionPairs: Map<string, CollisionPair> = new Map();
  private frameCounter: number = 0;

  // 성능 통계
  private stats = {
    totalShapes: 0,
    broadPhaseChecks: 0,
    narrowPhaseChecks: 0,
    actualCollisions: 0,
    lastUpdateTime: 0,
    averageUpdateTime: 0,
    totalUpdateTime: 0,
    updateCount: 0,
  };

  private constructor() {
    this.spatialGrid = new SpatialHashGrid(64);
    this.eventManager = EventManager.getInstance();
  }

  static getInstance(): CollisionManager {
    if (!CollisionManager.instance) {
      CollisionManager.instance = new CollisionManager();
    }
    return CollisionManager.instance;
  }

  /**
   * 충돌 형태를 시스템에 추가
   */
  addShape(shape: CollisionShape): void {
    if (this.activeShapes.has(shape)) return;

    this.activeShapes.add(shape);
    this.spatialGrid.add(shape);
    this.stats.totalShapes++;
  }

  /**
   * 충돌 형태를 시스템에서 제거
   */
  removeShape(shape: CollisionShape): void {
    if (!this.activeShapes.has(shape)) return;

    this.activeShapes.delete(shape);
    this.spatialGrid.remove(shape);
    this.stats.totalShapes--;

    // 관련된 충돌 쌍 제거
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
   * 충돌 형태 위치 업데이트
   */
  updateShape(shape: CollisionShape): void {
    if (!this.activeShapes.has(shape)) return;

    this.spatialGrid.update(shape);
  }

  /**
   * 모든 충돌 검사 수행
   */
  update(): void {
    const startTime = performance.now();

    this.frameCounter++;
    this.stats.broadPhaseChecks = 0;
    this.stats.narrowPhaseChecks = 0;
    this.stats.actualCollisions = 0;

    // 모든 활성 형태에 대해 충돌 검사
    for (const shape of this.activeShapes) {
      this.checkCollisionsForShape(shape);
    }

    // 이전 프레임 충돌 쌍 정리
    this.cleanupOldCollisionPairs();

    const endTime = performance.now();
    const updateTime = endTime - startTime;

    this.stats.lastUpdateTime = updateTime;
    this.stats.totalUpdateTime += updateTime;
    this.stats.updateCount++;
    this.stats.averageUpdateTime =
      this.stats.totalUpdateTime / this.stats.updateCount;
  }

  /**
   * 특정 형태에 대한 충돌 검사
   */
  private checkCollisionsForShape(shape: CollisionShape): void {
    // 광역 검사 (Broad Phase) - 공간 해시 그리드 사용
    const potentialCollisions = this.spatialGrid.queryObject(shape);
    this.stats.broadPhaseChecks += potentialCollisions.length;

    for (const other of potentialCollisions) {
      // 레이어 마스크 검사
      if (!shape.canCollideWith(other)) continue;

      // 이미 검사한 쌍인지 확인 (중복 방지)
      const pairKey = this.getPairKey(shape, other);
      const existingPair = this.collisionPairs.get(pairKey);

      // 정밀 검사 (Narrow Phase)
      this.stats.narrowPhaseChecks++;
      const collisionInfo = shape.getCollisionInfo(other);

      if (collisionInfo.hasCollision) {
        this.stats.actualCollisions++;

        // 새로운 충돌인지 확인
        const isNewCollision =
          !existingPair ||
          existingPair.lastCollisionFrame < this.frameCounter - 1;

        // 충돌 쌍 정보 업데이트
        this.collisionPairs.set(pairKey, {
          shapeA: shape,
          shapeB: other,
          lastCollisionFrame: this.frameCounter,
        });

        // 충돌 이벤트 발생
        this.emitCollisionEvent(shape, other, collisionInfo, isNewCollision);
      }
    }
  }

  /**
   * 충돌 쌍 키 생성
   */
  private getPairKey(shapeA: CollisionShape, shapeB: CollisionShape): string {
    // 일관된 순서로 키 생성
    const idA = (shapeA as any).id || shapeA.constructor.name + Math.random();
    const idB = (shapeB as any).id || shapeB.constructor.name + Math.random();
    return idA < idB ? `${idA}-${idB}` : `${idB}-${idA}`;
  }

  /**
   * 충돌 이벤트 발생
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
    };

    const event: IEvent = {
      type: EventType.COLLISION,
      target: shapeA,
      data: eventData,
      timestamp: performance.now(),
    };

    this.eventManager.emitEvent(event);

    // 트리거가 아닌 경우에만 물리적 반응 처리
    if (!shapeA.isTrigger && !shapeB.isTrigger && isNewCollision) {
      this.handleCollisionResponse(shapeA, shapeB, collisionInfo);
    }
  }

  /**
   * 충돌 반응 처리 (기본적인 위치 보정)
   */
  private handleCollisionResponse(
    shapeA: CollisionShape,
    shapeB: CollisionShape,
    collisionInfo: CollisionInfo
  ): void {
    // 간단한 위치 보정 (실제 물리 엔진에서는 더 복잡한 처리 필요)
    const correction = collisionInfo.normal
      .clone()
      .multiplyScalar(collisionInfo.penetrationDepth * 0.5);

    shapeA.updatePosition(Vector2.subtract(shapeA.position, correction));
    shapeB.updatePosition(Vector2.add(shapeB.position, correction));

    // 공간 그리드 업데이트
    this.spatialGrid.update(shapeA);
    this.spatialGrid.update(shapeB);
  }

  /**
   * 오래된 충돌 쌍 정리
   */
  private cleanupOldCollisionPairs(): void {
    const keysToRemove: string[] = [];

    for (const [key, pair] of this.collisionPairs) {
      if (pair.lastCollisionFrame < this.frameCounter - 2) {
        keysToRemove.push(key);
      }
    }

    for (const key of keysToRemove) {
      this.collisionPairs.delete(key);
    }
  }

  /**
   * 특정 점에서 충돌 검사
   */
  queryPoint(position: Vector2, layer?: number): CollisionShape[] {
    const potentialShapes = this.spatialGrid.queryPoint(position);
    const result: CollisionShape[] = [];

    for (const shape of potentialShapes) {
      if (layer !== undefined && shape.layer !== layer) continue;

      if (shape instanceof AABB && shape.containsPoint(position)) {
        result.push(shape);
      } else if (shape instanceof Circle && shape.containsPoint(position)) {
        result.push(shape);
      }
    }

    return result;
  }

  /**
   * 특정 영역에서 충돌 검사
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
   * 레이캐스팅 (간단한 구현)
   */
  raycast(
    origin: Vector2,
    direction: Vector2,
    maxDistance: number = Infinity
  ): CollisionShape | null {
    const normalizedDir = direction.normalized();
    const stepSize = Math.min(this.spatialGrid['cellSize'] * 0.25, 8);
    let currentDistance = 0;

    while (currentDistance < maxDistance) {
      const currentPos = Vector2.add(
        origin,
        normalizedDir.clone().multiplyScalar(currentDistance)
      );
      const hits = this.queryPoint(currentPos);

      if (hits.length > 0) {
        return hits[0] || null;
      }

      currentDistance += stepSize;
    }

    return null;
  }

  /**
   * 성능 통계 얻기
   */
  getStats() {
    return {
      ...this.stats,
      spatialGridStats: this.spatialGrid.getStats(),
      activePairs: this.collisionPairs.size,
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
    this.spatialGrid.resetStats();
  }

  /**
   * 시스템 정리
   */
  cleanup(): void {
    this.activeShapes.clear();
    this.collisionPairs.clear();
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
   * 디버그 정보 얻기
   */
  getDebugInfo() {
    return {
      collisionManager: {
        activeShapes: this.stats.totalShapes,
        activePairs: this.collisionPairs.size,
        frameCounter: this.frameCounter,
        ...this.stats,
      },
      spatialGrid: this.spatialGrid.getDebugInfo(),
    };
  }
}
