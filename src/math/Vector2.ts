/**
 * 고성능 2D 벡터 클래스
 * 게임 엔진에서 자주 사용되는 벡터 연산들을 최적화
 * 메모리 할당을 최소화하여 가비지 컬렉션 부하 감소
 */
export class Vector2 {
  public x: number;
  public y: number;

  constructor(x: number = 0, y: number = 0) {
    this.x = x;
    this.y = y;
  }

  // 정적 팩토리 메서드들 (메모리 재사용)
  private static tempVectors: Vector2[] = [];
  private static tempIndex: number = 0;

  /**
   * 임시 벡터 가져오기 (메모리 할당 방지)
   */
  public static getTemp(): Vector2 {
    if (Vector2.tempIndex >= Vector2.tempVectors.length) {
      Vector2.tempVectors.push(new Vector2());
    }
    const result = Vector2.tempVectors[Vector2.tempIndex];
    if (result) {
      Vector2.tempIndex++;
      return result;
    }
    return new Vector2();
  }

  /**
   * 임시 벡터 반환
   */
  public static returnTemp(_vector: Vector2): void {
    if (Vector2.tempIndex > 0) {
      Vector2.tempIndex--;
    }
  }

  /**
   * 모든 임시 벡터 정리
   */
  public static clearTemp(): void {
    Vector2.tempIndex = 0;
  }

  // 기본 연산자들
  public set(x: number, y: number): Vector2 {
    this.x = x;
    this.y = y;
    return this;
  }

  public copy(other: Vector2): Vector2 {
    this.x = other.x;
    this.y = other.y;
    return this;
  }

  public clone(): Vector2 {
    return new Vector2(this.x, this.y);
  }

  public equals(other: Vector2): boolean {
    return this.x === other.x && this.y === other.y;
  }

  public equalsEpsilon(other: Vector2, epsilon: number = 0.0001): boolean {
    return (
      Math.abs(this.x - other.x) < epsilon &&
      Math.abs(this.y - other.y) < epsilon
    );
  }

  // 산술 연산 (메모리 할당 방지)
  public add(other: Vector2): Vector2 {
    this.x += other.x;
    this.y += other.y;
    return this;
  }

  public addScalar(scalar: number): Vector2 {
    this.x += scalar;
    this.y += scalar;
    return this;
  }

  public addXY(x: number, y: number): Vector2 {
    this.x += x;
    this.y += y;
    return this;
  }

  public subtract(other: Vector2): Vector2 {
    this.x -= other.x;
    this.y -= other.y;
    return this;
  }

  public subtractScalar(scalar: number): Vector2 {
    this.x -= scalar;
    this.y -= scalar;
    return this;
  }

  public subtractXY(x: number, y: number): Vector2 {
    this.x -= x;
    this.y -= y;
    return this;
  }

  public multiply(other: Vector2): Vector2 {
    this.x *= other.x;
    this.y *= other.y;
    return this;
  }

  public multiplyScalar(scalar: number): Vector2 {
    this.x *= scalar;
    this.y *= scalar;
    return this;
  }

  public multiplyXY(x: number, y: number): Vector2 {
    this.x *= x;
    this.y *= y;
    return this;
  }

  public divide(other: Vector2): Vector2 {
    this.x /= other.x;
    this.y /= other.y;
    return this;
  }

  public divideScalar(scalar: number): Vector2 {
    this.x /= scalar;
    this.y /= scalar;
    return this;
  }

  // 정규화 및 크기 관련
  public length(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  public lengthSquared(): number {
    return this.x * this.x + this.y * this.y;
  }

  public normalize(): Vector2 {
    const length = this.length();
    if (length > 0) {
      this.x /= length;
      this.y /= length;
    }
    return this;
  }

  public normalized(): Vector2 {
    return this.clone().normalize();
  }

  public magnitude(): number {
    return this.length();
  }

  public distanceTo(other: Vector2): number {
    return this.distance(other);
  }

  public setLength(length: number): Vector2 {
    return this.normalize().multiplyScalar(length);
  }

  public distance(other: Vector2): number {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  public distanceSquared(other: Vector2): number {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    return dx * dx + dy * dy;
  }

  public manhattanDistance(other: Vector2): number {
    return Math.abs(this.x - other.x) + Math.abs(this.y - other.y);
  }

  // 각도 관련
  public angle(): number {
    return Math.atan2(this.y, this.x);
  }

  public setAngle(angle: number): Vector2 {
    const length = this.length();
    this.x = Math.cos(angle) * length;
    this.y = Math.sin(angle) * length;
    return this;
  }

  public rotate(angle: number): Vector2 {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x = this.x * cos - this.y * sin;
    const y = this.x * sin + this.y * cos;
    this.x = x;
    this.y = y;
    return this;
  }

  public rotateAround(center: Vector2, angle: number): Vector2 {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const dx = this.x - center.x;
    const dy = this.y - center.y;
    this.x = center.x + dx * cos - dy * sin;
    this.y = center.y + dx * sin + dy * cos;
    return this;
  }

  // 내적 및 외적
  public dot(other: Vector2): number {
    return this.x * other.x + this.y * other.y;
  }

  public cross(other: Vector2): number {
    return this.x * other.y - this.y * other.x;
  }

  // 보간
  public lerp(other: Vector2, t: number): Vector2 {
    this.x += (other.x - this.x) * t;
    this.y += (other.y - this.y) * t;
    return this;
  }

  public slerp(other: Vector2, t: number): Vector2 {
    const dot = this.dot(other);
    const angle = Math.acos(Math.max(-1, Math.min(1, dot)));

    if (angle < 0.0001) {
      return this.lerp(other, t);
    }

    const sinAngle = Math.sin(angle);
    const sinT = Math.sin(t * angle);
    const sin1T = Math.sin((1 - t) * angle);

    this.x = (this.x * sin1T + other.x * sinT) / sinAngle;
    this.y = (this.y * sin1T + other.y * sinT) / sinAngle;
    return this;
  }

  // 유틸리티
  public clamp(min: Vector2, max: Vector2): Vector2 {
    this.x = Math.max(min.x, Math.min(max.x, this.x));
    this.y = Math.max(min.y, Math.min(max.y, this.y));
    return this;
  }

  public clampScalar(min: number, max: number): Vector2 {
    this.x = Math.max(min, Math.min(max, this.x));
    this.y = Math.max(min, Math.min(max, this.y));
    return this;
  }

  public floor(): Vector2 {
    this.x = Math.floor(this.x);
    this.y = Math.floor(this.y);
    return this;
  }

  public ceil(): Vector2 {
    this.x = Math.ceil(this.x);
    this.y = Math.ceil(this.y);
    return this;
  }

  public round(): Vector2 {
    this.x = Math.round(this.x);
    this.y = Math.round(this.y);
    return this;
  }

  public abs(): Vector2 {
    this.x = Math.abs(this.x);
    this.y = Math.abs(this.y);
    return this;
  }

  public min(other: Vector2): Vector2 {
    this.x = Math.min(this.x, other.x);
    this.y = Math.min(this.y, other.y);
    return this;
  }

  public max(other: Vector2): Vector2 {
    this.x = Math.max(this.x, other.x);
    this.y = Math.max(this.y, other.y);
    return this;
  }

  // 정적 메서드들
  public static add(a: Vector2, b: Vector2): Vector2 {
    return new Vector2(a.x + b.x, a.y + b.y);
  }

  public static subtract(a: Vector2, b: Vector2): Vector2 {
    return new Vector2(a.x - b.x, a.y - b.y);
  }

  public static multiply(a: Vector2, b: Vector2): Vector2 {
    return new Vector2(a.x * b.x, a.y * b.y);
  }

  public static divide(a: Vector2, b: Vector2): Vector2 {
    return new Vector2(a.x / b.x, a.y / b.y);
  }

  public static lerp(a: Vector2, b: Vector2, t: number): Vector2 {
    return new Vector2(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
  }

  public static distance(a: Vector2, b: Vector2): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  public static angle(a: Vector2, b: Vector2): number {
    return Math.atan2(b.y - a.y, b.x - a.x);
  }

  // 상수 벡터들
  public static readonly ZERO = new Vector2(0, 0);
  public static readonly ONE = new Vector2(1, 1);
  public static readonly UP = new Vector2(0, -1);
  public static readonly DOWN = new Vector2(0, 1);
  public static readonly LEFT = new Vector2(-1, 0);
  public static readonly RIGHT = new Vector2(1, 0);

  // 문자열 변환
  public toString(): string {
    return `Vector2(${this.x.toFixed(2)}, ${this.y.toFixed(2)})`;
  }

  public toArray(): [number, number] {
    return [this.x, this.y];
  }

  public toObject(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }
}
