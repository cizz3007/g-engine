/**
 * 컴포넌트 시스템의 기본 클래스
 * GameMaker의 behavior 시스템을 참고하여 설계
 * 재사용 가능하고 모듈화된 기능을 제공
 */
export abstract class Component {
  // 기본 속성
  public gameObject: any = null;
  public isEnabled: boolean = true;
  public isVisible: boolean = true;
  public priority: number = 0; // 업데이트 우선순위

  // 성능 최적화
  private isDirty: boolean = false;
  protected lastUpdateTime: number = 0; // protected로 변경하여 하위 클래스에서 접근 가능
  private updateInterval: number = 0; // 0 = 매 프레임 업데이트

  // 객체 풀링 지원
  private isPooled: boolean = false;

  constructor() {
    // 기본 구현
  }

  /**
   * 컴포넌트가 게임 오브젝트에 연결될 때 호출
   */
  public onAttach(): void {
    // 기본 구현 - 오버라이드 가능
  }

  /**
   * 컴포넌트가 게임 오브젝트에서 분리될 때 호출
   */
  public onDetach(): void {
    // 기본 구현 - 오버라이드 가능
  }

  /**
   * 컴포넌트가 활성화될 때 호출
   */
  public onEnable(): void {
    // 기본 구현 - 오버라이드 가능
  }

  /**
   * 컴포넌트가 비활성화될 때 호출
   */
  public onDisable(): void {
    // 기본 구현 - 오버라이드 가능
  }

  /**
   * 컴포넌트가 파괴될 때 호출
   */
  public onDestroy(): void {
    // 기본 구현 - 오버라이드 가능
  }

  /**
   * 매 프레임 업데이트 호출
   * GameMaker의 Step 이벤트와 유사
   */
  public update(deltaTime: number): void {
    if (!this.isEnabled || !this.gameObject) return;

    // 업데이트 간격 체크
    if (this.updateInterval > 0) {
      const currentTime = performance.now();
      if (currentTime - this.lastUpdateTime < this.updateInterval) {
        return;
      }
      this.lastUpdateTime = currentTime;
    }

    // 실제 업데이트 로직 (하위 클래스에서 구현)
    this.onUpdate(deltaTime);
  }

  /**
   * 실제 업데이트 로직 (추상 메서드)
   */
  protected abstract onUpdate(deltaTime: number): void;

  /**
   * 렌더링 호출 (선택적)
   * GameMaker의 Draw 이벤트와 유사
   */
  public render?(renderer: any): void {
    if (!this.isVisible || !this.gameObject) return;

    // 실제 렌더링 로직 (하위 클래스에서 구현)
    if (this.onRender) {
      this.onRender(renderer);
    }
  }

  /**
   * 실제 렌더링 로직 (선택적)
   */
  protected onRender?(renderer: any): void;

  /**
   * 컴포넌트 활성화/비활성화
   */
  public setEnabled(enabled: boolean): void {
    if (this.isEnabled === enabled) return;

    this.isEnabled = enabled;

    if (enabled) {
      this.onEnable();
    } else {
      this.onDisable();
    }
  }

  /**
   * 컴포넌트 가시성 설정
   */
  public setVisible(visible: boolean): void {
    this.isVisible = visible;
  }

  /**
   * 업데이트 우선순위 설정
   */
  public setPriority(priority: number): void {
    this.priority = priority;
  }

  /**
   * 업데이트 간격 설정
   */
  public setUpdateInterval(interval: number): void {
    this.updateInterval = Math.max(0, interval);
  }

  /**
   * 더티 플래그 설정
   */
  public setDirty(dirty: boolean = true): void {
    this.isDirty = dirty;
  }

  /**
   * 더티 상태 확인
   */
  public isComponentDirty(): boolean {
    return this.isDirty;
  }

  /**
   * 게임 오브젝트의 Transform 컴포넌트 가져오기
   */
  public getTransform() {
    return this.gameObject?.transform;
  }

  /**
   * 게임 오브젝트의 위치 가져오기
   */
  public getPosition() {
    return this.gameObject?.transform.position;
  }

  /**
   * 게임 오브젝트의 회전 가져오기
   */
  public getRotation() {
    return this.gameObject?.transform.rotation;
  }

  /**
   * 게임 오브젝트의 크기 가져오기
   */
  public getScale() {
    return this.gameObject?.transform.scale;
  }

  /**
   * 다른 컴포넌트 가져오기
   */
  public getComponent<T extends Component>(
    componentType: new (...args: any[]) => T
  ): T | null {
    return this.gameObject?.getComponent(componentType) || null;
  }

  /**
   * 다른 컴포넌트 존재 여부 확인
   */
  public hasComponent<T extends Component>(
    componentType: new (...args: any[]) => T
  ): boolean {
    return this.gameObject?.hasComponent(componentType) || false;
  }

  /**
   * 모든 컴포넌트 가져오기
   */
  public getAllComponents(): Component[] {
    return this.gameObject?.getAllComponents() || [];
  }

  /**
   * 자식 게임 오브젝트 가져오기
   */
  public getChildren(): any[] {
    return this.gameObject?.getChildren() || [];
  }

  /**
   * 부모 게임 오브젝트 가져오기
   */
  public getParent(): any {
    return this.gameObject?.getParent() || null;
  }

  /**
   * 객체 풀링 초기화
   */
  public initializeForPool?(): void {
    this.isPooled = true;
    this.isEnabled = false;
    this.isVisible = false;
    this.isDirty = false;
    this.lastUpdateTime = 0;
  }

  /**
   * 객체 풀링에서 활성화
   */
  public activateFromPool?(): void {
    this.isPooled = false;
    this.isEnabled = true;
    this.isVisible = true;
    this.isDirty = true;
  }

  /**
   * 객체 풀링으로 반환
   */
  public returnToPool?(): void {
    this.isPooled = false;
    this.isEnabled = false;
    this.isVisible = false;
    this.isDirty = false;
  }

  /**
   * 컴포넌트 복사 (프로토타입 패턴)
   */
  public clone(): Component {
    const cloned = Object.create(Object.getPrototypeOf(this));
    Object.assign(cloned, this);

    // 게임 오브젝트 참조는 null로 설정
    cloned.gameObject = null;

    return cloned;
  }

  /**
   * 컴포넌트 정보 문자열
   */
  public toString(): string {
    return `${this.constructor.name} (enabled: ${this.isEnabled}, visible: ${this.isVisible})`;
  }

  /**
   * 디버그 정보
   */
  public debugInfo(): string {
    return `Component: ${this.constructor.name}
  Enabled: ${this.isEnabled}
  Visible: ${this.isVisible}
  Priority: ${this.priority}
  Update Interval: ${this.updateInterval}ms
  Dirty: ${this.isDirty}
  Pooled: ${this.isPooled}`;
  }
}
