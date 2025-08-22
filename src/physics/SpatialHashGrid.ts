import { Vector2 } from '../math/Vector2';

import { CollisionShape, AABB } from './CollisionShape';

/**
 * 공간 해시 그리드의 셀
 */
class SpatialCell {
  public objects: Set<CollisionShape> = new Set();

  add(shape: CollisionShape): void {
    this.objects.add(shape);
  }

  remove(shape: CollisionShape): void {
    this.objects.delete(shape);
  }

  clear(): void {
    this.objects.clear();
  }

  isEmpty(): boolean {
    return this.objects.size === 0;
  }
}

/**
 * 공간 해시 그리드 - 효율적인 광역 충돌 감지를 위한 자료구조
 */
export class SpatialHashGrid {
  private cellSize: number;
  private grid: Map<string, SpatialCell> = new Map();
  private objectToCells: Map<CollisionShape, Set<string>> = new Map();

  // 성능 통계
  private stats = {
    totalObjects: 0,
    activeCells: 0,
    lastUpdateTime: 0,
    queryCount: 0,
    totalQueryTime: 0,
  };

  constructor(cellSize: number = 64) {
    this.cellSize = cellSize;
  }

  /**
   * 셀 키 생성
   */
  private getCellKey(x: number, y: number): string {
    return `${Math.floor(x / this.cellSize)},${Math.floor(y / this.cellSize)}`;
  }

  /**
   * 셀 얻기 (없으면 생성)
   */
  private getCell(key: string): SpatialCell {
    let cell = this.grid.get(key);
    if (!cell) {
      cell = new SpatialCell();
      this.grid.set(key, cell);
    }
    return cell;
  }

  /**
   * 바운딩 박스가 겹치는 모든 셀 키 얻기
   */
  private getCellKeysForBounds(bounds: AABB): string[] {
    const keys: string[] = [];

    const minCellX = Math.floor(bounds.left / this.cellSize);
    const maxCellX = Math.floor(bounds.right / this.cellSize);
    const minCellY = Math.floor(bounds.top / this.cellSize);
    const maxCellY = Math.floor(bounds.bottom / this.cellSize);

    for (let x = minCellX; x <= maxCellX; x++) {
      for (let y = minCellY; y <= maxCellY; y++) {
        keys.push(this.getCellKey(x * this.cellSize, y * this.cellSize));
      }
    }

    return keys;
  }

  /**
   * 객체를 그리드에 추가
   */
  add(shape: CollisionShape): void {
    this.remove(shape); // 이미 있다면 먼저 제거

    const bounds = shape.getBoundingBox();
    const cellKeys = this.getCellKeysForBounds(bounds);
    const cellSet = new Set<string>();

    for (const key of cellKeys) {
      const cell = this.getCell(key);
      cell.add(shape);
      cellSet.add(key);
    }

    this.objectToCells.set(shape, cellSet);
    this.stats.totalObjects++;
  }

  /**
   * 객체를 그리드에서 제거
   */
  remove(shape: CollisionShape): void {
    const cellKeys = this.objectToCells.get(shape);
    if (!cellKeys) return;

    for (const key of cellKeys) {
      const cell = this.grid.get(key);
      if (cell) {
        cell.remove(shape);
        if (cell.isEmpty()) {
          this.grid.delete(key);
        }
      }
    }

    this.objectToCells.delete(shape);
    this.stats.totalObjects--;
  }

  /**
   * 객체 위치 업데이트
   */
  update(shape: CollisionShape): void {
    const oldCellKeys = this.objectToCells.get(shape);
    if (!oldCellKeys) {
      this.add(shape);
      return;
    }

    const bounds = shape.getBoundingBox();
    const newCellKeys = this.getCellKeysForBounds(bounds);
    const newCellSet = new Set(newCellKeys);

    // 새로운 셀에 추가
    for (const key of newCellKeys) {
      if (!oldCellKeys.has(key)) {
        const cell = this.getCell(key);
        cell.add(shape);
      }
    }

    // 이전 셀에서 제거
    for (const key of oldCellKeys) {
      if (!newCellSet.has(key)) {
        const cell = this.grid.get(key);
        if (cell) {
          cell.remove(shape);
          if (cell.isEmpty()) {
            this.grid.delete(key);
          }
        }
      }
    }

    this.objectToCells.set(shape, newCellSet);
  }

  /**
   * 특정 영역과 겹치는 모든 객체 쿼리
   */
  query(bounds: AABB): CollisionShape[] {
    const startTime = performance.now();
    const result: CollisionShape[] = [];
    const seen = new Set<CollisionShape>();

    const cellKeys = this.getCellKeysForBounds(bounds);

    for (const key of cellKeys) {
      const cell = this.grid.get(key);
      if (!cell) continue;

      for (const shape of cell.objects) {
        if (seen.has(shape)) continue;
        seen.add(shape);

        // 실제 바운딩 박스 겹침 검사
        if (this.boundsOverlap(bounds, shape.getBoundingBox())) {
          result.push(shape);
        }
      }
    }

    const endTime = performance.now();
    this.stats.queryCount++;
    this.stats.totalQueryTime += endTime - startTime;

    return result;
  }

  /**
   * 특정 점 주변의 객체들 쿼리
   */
  queryPoint(position: Vector2, radius: number = 0): CollisionShape[] {
    const bounds = new AABB(position, radius * 2, radius * 2);
    return this.query(bounds);
  }

  /**
   * 특정 객체와 잠재적으로 충돌할 수 있는 객체들 쿼리
   */
  queryObject(shape: CollisionShape): CollisionShape[] {
    const bounds = shape.getBoundingBox();
    return this.query(bounds).filter(other => other !== shape);
  }

  /**
   * 두 바운딩 박스가 겹치는지 검사
   */
  private boundsOverlap(a: AABB, b: AABB): boolean {
    return !(
      a.right < b.left ||
      a.left > b.right ||
      a.bottom < b.top ||
      a.top > b.bottom
    );
  }

  /**
   * 그리드 전체 클리어
   */
  clear(): void {
    this.grid.clear();
    this.objectToCells.clear();
    this.stats.totalObjects = 0;
    this.stats.activeCells = 0;
  }

  /**
   * 성능 통계 얻기
   */
  getStats() {
    return {
      ...this.stats,
      activeCells: this.grid.size,
      averageQueryTime:
        this.stats.queryCount > 0
          ? this.stats.totalQueryTime / this.stats.queryCount
          : 0,
    };
  }

  /**
   * 통계 리셋
   */
  resetStats(): void {
    this.stats.queryCount = 0;
    this.stats.totalQueryTime = 0;
    this.stats.lastUpdateTime = 0;
  }

  /**
   * 셀 크기 변경 (그리드 재구성)
   */
  setCellSize(newCellSize: number): void {
    if (newCellSize === this.cellSize) return;

    const allObjects: CollisionShape[] = [];
    for (const shape of this.objectToCells.keys()) {
      allObjects.push(shape);
    }

    this.clear();
    this.cellSize = newCellSize;

    for (const shape of allObjects) {
      this.add(shape);
    }
  }

  /**
   * 그리드 상태 디버그 정보
   */
  getDebugInfo() {
    const cellDistribution: { [key: number]: number } = {};

    for (const cell of this.grid.values()) {
      const count = cell.objects.size;
      cellDistribution[count] = (cellDistribution[count] || 0) + 1;
    }

    return {
      totalCells: this.grid.size,
      totalObjects: this.stats.totalObjects,
      cellSize: this.cellSize,
      cellDistribution,
      averageObjectsPerCell:
        this.stats.totalObjects / Math.max(1, this.grid.size),
    };
  }
}
