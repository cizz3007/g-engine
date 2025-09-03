/**
 * 고성능 2D 벡터 클래스
 * 다양한 수학적, 물리학적 계산을 지원합니다.
 */
export class Vector2 {
  private _x: number;
  private _y: number;

  constructor(x: number = 0, y: number = 0) {
    this._x = x;
    this._y = y;
  }

  // 기본 접근자
  get x(): number { return this._x; }
  get y(): number { return this._y; }
  set x(value: number) { this._x = value; }
  set y(value: number) { this._y = value; }

  // 정적 팩토리 메서드들
  static get zero(): Vector2 { return new Vector2(0, 0); }
  static get one(): Vector2 { return new Vector2(1, 1); }
  static get up(): Vector2 { return new Vector2(0, 1); }
  static get down(): Vector2 { return new Vector2(0, -1); }
  static get left(): Vector2 { return new Vector2(-1, 0); }
  static get right(): Vector2 { return new Vector2(1, 0); }
  static get upLeft(): Vector2 { return new Vector2(-1, 1); }
  static get upRight(): Vector2 { return new Vector2(1, 1); }
  static get downLeft(): Vector2 { return new Vector2(-1, -1); }
  static get downRight(): Vector2 { return new Vector2(1, -1); }

  // 기본 연산 메서드들 (성능 최적화)
  add(other: Vector2): Vector2 {
    return new Vector2(this._x + other._x, this._y + other._y);
  }

  addInPlace(other: Vector2): Vector2 {
    this._x += other._x;
    this._y += other._y;
    return this;
  }

  subtract(other: Vector2): Vector2 {
    return new Vector2(this._x - other._x, this._y - other._y);
  }

  subtractInPlace(other: Vector2): Vector2 {
    this._x -= other._x;
    this._y -= other._y;
    return this;
  }

  multiply(scalar: number): Vector2 {
    return new Vector2(this._x * scalar, this._y * scalar);
  }

  multiplyInPlace(scalar: number): Vector2 {
    this._x *= scalar;
    this._y *= scalar;
    return this;
  }

  divide(scalar: number): Vector2 {
    const inv = 1 / scalar;
    return new Vector2(this._x * inv, this._y * inv);
  }

  divideInPlace(scalar: number): Vector2 {
    const inv = 1 / scalar;
    this._x *= inv;
    this._y *= inv;
    return this;
  }

  // 벡터 연산 메서드들
  dot(other: Vector2): number {
    return this._x * other._x + this._y * other._y;
  }

  cross(other: Vector2): number {
    return this._x * other._y - this._y * other._x;
  }

  // 수학적 계산 메서드들
  magnitude(): number {
    return Math.sqrt(this._x * this._x + this._y * this._y);
  }

  magnitudeSquared(): number {
    return this._x * this._x + this._y * this._y;
  }

  normalize(): Vector2 {
    const mag = this.magnitude();
    if (mag === 0) return Vector2.zero;
    const inv = 1 / mag;
    return new Vector2(this._x * inv, this._y * inv);
  }

  normalizeInPlace(): Vector2 {
    const mag = this.magnitude();
    if (mag === 0) return this;
    const inv = 1 / mag;
    this._x *= inv;
    this._y *= inv;
    return this;
  }

  // 물리학적 계산 메서드들
  distance(other: Vector2): number {
    const dx = this._x - other._x;
    const dy = this._y - other._y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  distanceSquared(other: Vector2): number {
    const dx = this._x - other._x;
    const dy = this._y - other._y;
    return dx * dx + dy * dy;
  }

  angle(): number {
    return Math.atan2(this._y, this._x);
  }

  angleTo(other: Vector2): number {
    return Math.atan2(other._y - this._y, other._x - this._x);
  }

  // 회전 및 변환 메서드들
  rotate(angle: number): Vector2 {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return new Vector2(
      this._x * cos - this._y * sin,
      this._x * sin + this._y * cos
    );
  }

  rotateInPlace(angle: number): Vector2 {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const newX = this._x * cos - this._y * sin;
    const newY = this._x * sin + this._y * cos;
    this._x = newX;
    this._y = newY;
    return this;
  }

  rotateAround(center: Vector2, angle: number): Vector2 {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const dx = this._x - center._x;
    const dy = this._y - center._y;
    return new Vector2(
      center._x + dx * cos - dy * sin,
      center._y + dx * sin + dy * cos
    );
  }

  // 보간 메서드들
  lerp(other: Vector2, t: number): Vector2 {
    const clampedT = Math.max(0, Math.min(1, t));
    return new Vector2(
      this._x + (other._x - this._x) * clampedT,
      this._y + (other._y - this._y) * clampedT
    );
  }

  slerp(other: Vector2, t: number): Vector2 {
    const clampedT = Math.max(0, Math.min(1, t));
    const dot = this.dot(other);
    const clampedDot = Math.max(-1, Math.min(1, dot));
    const theta = Math.acos(clampedDot) * clampedT;
    
    if (Math.abs(clampedDot) > 0.9995) {
      return this.lerp(other, clampedT);
    }
    
    const relativeVec = other.subtract(this.multiply(clampedDot)).normalize();
    return this.multiply(Math.cos(theta)).add(relativeVec.multiply(Math.sin(theta)));
  }

  // 유틸리티 메서드들
  clone(): Vector2 {
    return new Vector2(this._x, this._y);
  }

  copyFrom(other: Vector2): Vector2 {
    this._x = other._x;
    this._y = other._y;
    return this;
  }

  set(x: number, y: number): Vector2 {
    this._x = x;
    this._y = y;
    return this;
  }

  equals(other: Vector2, epsilon: number = 0.0001): boolean {
    return Math.abs(this._x - other._x) < epsilon && 
           Math.abs(this._y - other._y) < epsilon;
  }

  isZero(epsilon: number = 0.0001): boolean {
    return Math.abs(this._x) < epsilon && Math.abs(this._y) < epsilon;
  }

  // 고급 수학적 메서드들
  reflect(normal: Vector2): Vector2 {
    const dot = this.dot(normal);
    return this.subtract(normal.multiply(2 * dot));
  }

  refract(normal: Vector2, refractionIndex: number): Vector2 {
    const dot = this.dot(normal);
    const k = 1 - refractionIndex * refractionIndex * (1 - dot * dot);
    if (k < 0) return Vector2.zero;
    return this.multiply(refractionIndex).subtract(normal.multiply(refractionIndex * dot + Math.sqrt(k)));
  }

  // 물리학적 시뮬레이션 메서드들
  project(other: Vector2): Vector2 {
    const dot = this.dot(other);
    const magSq = other.magnitudeSquared();
    if (magSq === 0) return Vector2.zero;
    return other.multiply(dot / magSq);
  }

  reject(other: Vector2): Vector2 {
    return this.subtract(this.project(other));
  }

  // 게임 개발 유틸리티 메서드들
  moveTowards(target: Vector2, maxDistanceDelta: number): Vector2 {
    const toVector = target.subtract(this);
    const dist = toVector.magnitude();
    if (dist <= maxDistanceDelta || dist === 0) {
      return target.clone();
    }
    return this.add(toVector.multiply(maxDistanceDelta / dist));
  }

  clampMagnitude(maxLength: number): Vector2 {
    const mag = this.magnitude();
    if (mag <= maxLength) return this.clone();
    return this.normalize().multiply(maxLength);
  }

  // 통계적 메서드들
  min(other: Vector2): Vector2 {
    return new Vector2(
      Math.min(this._x, other._x),
      Math.min(this._y, other._y)
    );
  }

  max(other: Vector2): Vector2 {
    return new Vector2(
      Math.max(this._x, other._x),
      Math.max(this._y, other._y)
    );
  }

  // 배열 변환 메서드들
  toArray(): [number, number] {
    return [this._x, this._y];
  }

  toFloat32Array(): Float32Array {
    return new Float32Array([this._x, this._y]);
  }

  fromArray(array: [number, number] | Float32Array | number[]): Vector2 {
    if (array && array.length >= 2) {
      this._x = Number(array[0]) || 0;
      this._y = Number(array[1]) || 0;
    } else {
      this._x = 0;
      this._y = 0;
    }
    return this;
  }

  // 문자열 표현
  toString(): string {
    return `Vector2(${this._x.toFixed(4)}, ${this._y.toFixed(4)})`;
  }

  // JSON 직렬화
  toJSON(): { x: number; y: number } {
    return { x: this._x, y: this._y };
  }

  // 정적 유틸리티 메서드들
  static fromAngle(angle: number, magnitude: number = 1): Vector2 {
    return new Vector2(
      Math.cos(angle) * magnitude,
      Math.sin(angle) * magnitude
    );
  }

  static random(magnitude: number = 1): Vector2 {
    const angle = Math.random() * Math.PI * 2;
    return Vector2.fromAngle(angle, magnitude);
  }

  static randomInRange(minMagnitude: number, maxMagnitude: number): Vector2 {
    const magnitude = minMagnitude + Math.random() * (maxMagnitude - minMagnitude);
    return Vector2.random(magnitude);
  }

  static average(vectors: Vector2[]): Vector2 {
    if (vectors.length === 0) return Vector2.zero;
    let sumX = 0, sumY = 0;
    for (const vec of vectors) {
      sumX += vec._x;
      sumY += vec._y;
    }
    return new Vector2(sumX / vectors.length, sumY / vectors.length);
  }

  static weightedAverage(vectors: Vector2[], weights: number[]): Vector2 {
    if (vectors.length === 0 || vectors.length !== weights.length) return Vector2.zero;
    let sumX = 0, sumY = 0, totalWeight = 0;
    for (let i = 0; i < vectors.length; i++) {
      const vector = vectors[i];
      const weight = weights[i];
      if (vector && weight !== undefined) {
        sumX += vector._x * weight;
        sumY += vector._y * weight;
        totalWeight += weight;
      }
    }
    if (totalWeight === 0) return Vector2.zero;
    return new Vector2(sumX / totalWeight, sumY / totalWeight);
  }
}
