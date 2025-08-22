import { Vector2 } from '../math/Vector2';

/**
 * 충돌 형태 타입
 */
export enum CollisionShapeType {
  AABB = 'aabb', // Axis-Aligned Bounding Box
  CIRCLE = 'circle', // 원형
  POLYGON = 'polygon', // 다각형
}

/**
 * 충돌 결과 정보
 */
export interface CollisionInfo {
  hasCollision: boolean;
  penetrationDepth: number;
  normal: Vector2;
  contactPoint: Vector2;
}

/**
 * 기본 충돌 형태 추상 클래스
 */
export abstract class CollisionShape {
  public type: CollisionShapeType;
  public position: Vector2;
  public isTrigger: boolean = false;
  public layer: number = 0;
  public mask: number = 0xffffffff;

  constructor(type: CollisionShapeType, position: Vector2 = new Vector2()) {
    this.type = type;
    this.position = position.clone();
  }

  /**
   * 다른 충돌 형태와의 충돌 검사
   */
  abstract intersects(other: CollisionShape): boolean;

  /**
   * 상세 충돌 정보 계산
   */
  abstract getCollisionInfo(other: CollisionShape): CollisionInfo;

  /**
   * 바운딩 박스 계산
   */
  abstract getBoundingBox(): AABB;

  /**
   * 형태 업데이트 (위치 변경 등)
   */
  updatePosition(newPosition: Vector2): void {
    this.position.copy(newPosition);
  }

  /**
   * 레이어 마스크 검사
   */
  canCollideWith(other: CollisionShape): boolean {
    return (this.mask & (1 << other.layer)) !== 0;
  }
}

/**
 * AABB (Axis-Aligned Bounding Box) 충돌 형태
 */
export class AABB extends CollisionShape {
  public width: number;
  public height: number;

  constructor(
    position: Vector2 = new Vector2(),
    width: number = 1,
    height: number = 1
  ) {
    super(CollisionShapeType.AABB, position);
    this.width = width;
    this.height = height;
  }

  get left(): number {
    return this.position.x - this.width * 0.5;
  }
  get right(): number {
    return this.position.x + this.width * 0.5;
  }
  get top(): number {
    return this.position.y - this.height * 0.5;
  }
  get bottom(): number {
    return this.position.y + this.height * 0.5;
  }

  intersects(other: CollisionShape): boolean {
    if (other.type === CollisionShapeType.AABB) {
      const otherAABB = other as AABB;
      return !(
        this.right < otherAABB.left ||
        this.left > otherAABB.right ||
        this.bottom < otherAABB.top ||
        this.top > otherAABB.bottom
      );
    } else if (other.type === CollisionShapeType.CIRCLE) {
      return this.intersectsCircle(other as Circle);
    }
    // TODO: 다각형과의 충돌 검사 구현
    return false;
  }

  public intersectsCircle(circle: Circle): boolean {
    const closestX = Math.max(
      this.left,
      Math.min(circle.position.x, this.right)
    );
    const closestY = Math.max(
      this.top,
      Math.min(circle.position.y, this.bottom)
    );

    const distanceX = circle.position.x - closestX;
    const distanceY = circle.position.y - closestY;

    return (
      distanceX * distanceX + distanceY * distanceY <=
      circle.radius * circle.radius
    );
  }

  getCollisionInfo(other: CollisionShape): CollisionInfo {
    const info: CollisionInfo = {
      hasCollision: false,
      penetrationDepth: 0,
      normal: new Vector2(),
      contactPoint: new Vector2(),
    };

    if (!this.intersects(other)) {
      return info;
    }

    info.hasCollision = true;

    if (other.type === CollisionShapeType.AABB) {
      const otherAABB = other as AABB;

      const overlapX =
        Math.min(this.right, otherAABB.right) -
        Math.max(this.left, otherAABB.left);
      const overlapY =
        Math.min(this.bottom, otherAABB.bottom) -
        Math.max(this.top, otherAABB.top);

      if (overlapX < overlapY) {
        info.penetrationDepth = overlapX;
        info.normal.x = this.position.x < otherAABB.position.x ? -1 : 1;
        info.normal.y = 0;
        info.contactPoint.x =
          this.position.x < otherAABB.position.x ? this.right : this.left;
        info.contactPoint.y = this.position.y;
      } else {
        info.penetrationDepth = overlapY;
        info.normal.x = 0;
        info.normal.y = this.position.y < otherAABB.position.y ? -1 : 1;
        info.contactPoint.x = this.position.x;
        info.contactPoint.y =
          this.position.y < otherAABB.position.y ? this.bottom : this.top;
      }
    }

    return info;
  }

  getBoundingBox(): AABB {
    return new AABB(this.position.clone(), this.width, this.height);
  }

  /**
   * 점이 AABB 내부에 있는지 검사
   */
  containsPoint(point: Vector2): boolean {
    return (
      point.x >= this.left &&
      point.x <= this.right &&
      point.y >= this.top &&
      point.y <= this.bottom
    );
  }
}

/**
 * 원형 충돌 형태
 */
export class Circle extends CollisionShape {
  public radius: number;

  constructor(position: Vector2 = new Vector2(), radius: number = 1) {
    super(CollisionShapeType.CIRCLE, position);
    this.radius = radius;
  }

  intersects(other: CollisionShape): boolean {
    if (other.type === CollisionShapeType.CIRCLE) {
      const otherCircle = other as Circle;
      const distance = this.position.distanceTo(otherCircle.position);
      return distance <= this.radius + otherCircle.radius;
    } else if (other.type === CollisionShapeType.AABB) {
      return (other as AABB).intersectsCircle(this);
    }
    // TODO: 다각형과의 충돌 검사 구현
    return false;
  }

  getCollisionInfo(other: CollisionShape): CollisionInfo {
    const info: CollisionInfo = {
      hasCollision: false,
      penetrationDepth: 0,
      normal: new Vector2(),
      contactPoint: new Vector2(),
    };

    if (!this.intersects(other)) {
      return info;
    }

    info.hasCollision = true;

    if (other.type === CollisionShapeType.CIRCLE) {
      const otherCircle = other as Circle;
      const direction = Vector2.subtract(otherCircle.position, this.position);
      const distance = direction.magnitude();
      const totalRadius = this.radius + otherCircle.radius;

      info.penetrationDepth = totalRadius - distance;
      info.normal = direction.normalized();
      const normalScaled = info.normal.clone().multiplyScalar(this.radius);
      info.contactPoint = Vector2.add(this.position, normalScaled);
    }

    return info;
  }

  getBoundingBox(): AABB {
    return new AABB(this.position.clone(), this.radius * 2, this.radius * 2);
  }

  /**
   * 점이 원 내부에 있는지 검사
   */
  containsPoint(point: Vector2): boolean {
    return this.position.distanceTo(point) <= this.radius;
  }
}

/**
 * 다각형 충돌 형태 (향후 구현)
 */
export class Polygon extends CollisionShape {
  public vertices: Vector2[];

  constructor(position: Vector2 = new Vector2(), vertices: Vector2[] = []) {
    super(CollisionShapeType.POLYGON, position);
    this.vertices = vertices.map(v => v.clone());
  }

  intersects(_other: CollisionShape): boolean {
    // TODO: SAT (Separating Axis Theorem) 구현
    return false;
  }

  getCollisionInfo(_other: CollisionShape): CollisionInfo {
    // TODO: 다각형 충돌 정보 계산 구현
    return {
      hasCollision: false,
      penetrationDepth: 0,
      normal: new Vector2(),
      contactPoint: new Vector2(),
    };
  }

  getBoundingBox(): AABB {
    if (this.vertices.length === 0) {
      return new AABB(this.position.clone(), 0, 0);
    }

    const firstVertex = this.vertices[0];
    if (!firstVertex) {
      return new AABB(this.position.clone(), 0, 0);
    }

    let minX = firstVertex.x;
    let maxX = firstVertex.x;
    let minY = firstVertex.y;
    let maxY = firstVertex.y;

    for (const vertex of this.vertices) {
      minX = Math.min(minX, vertex.x);
      maxX = Math.max(maxX, vertex.x);
      minY = Math.min(minY, vertex.y);
      maxY = Math.max(maxY, vertex.y);
    }

    const width = maxX - minX;
    const height = maxY - minY;
    const center = new Vector2(minX + width * 0.5, minY + height * 0.5);

    return new AABB(center, width, height);
  }

  containsPoint(_point: Vector2): boolean {
    // TODO: Point-in-polygon 알고리즘 구현
    return false;
  }
}
