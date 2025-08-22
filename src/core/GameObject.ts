import { Component } from './Component';
import {
  EventManager,
  EventType,
  IEvent,
  IEventListener,
} from './EventManager';
import { Transform } from './Transform';

/**
 * 게임 오브젝트의 기본 클래스
 * GameMaker의 instance 시스템을 참고하여 설계
 * 컴포넌트 기반 아키텍처로 확장성과 성능 최적화
 */
export class GameObject implements IEventListener {
  // 기본 속성
  public id: string;
  public name: string;
  public isActive: boolean = true;
  public isVisible: boolean = true;
  public layer: number = 0;
  public depth: number = 0;

  // Transform 컴포넌트 (항상 존재)
  public transform: Transform;

  // 컴포넌트 관리
  private components: Map<string, Component> = new Map();
  private componentUpdateOrder: string[] = [];

  // 부모-자식 관계
  private parent: GameObject | null = null;
  private children: GameObject[] = [];

  // 이벤트 관리
  private eventManager: EventManager;

  constructor(name: string = 'GameObject') {
    this.id = this.generateId();
    this.name = name;

    // Transform을 컴포넌트로 등록
    this.transform = new Transform();
    this.addComponent(this.transform);

    // 이벤트 매니저 등록
    this.eventManager = EventManager.getInstance();
    this.eventManager.addEventListener(EventType.CREATE, this);
    this.eventManager.addEventListener(EventType.DESTROY, this);
    this.eventManager.addEventListener(EventType.STEP, this);
    this.eventManager.addEventListener(EventType.DRAW, this);
  }

  /**
   * 고유 ID 생성
   */
  private generateId(): string {
    return `obj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 컴포넌트 추가
   */
  public addComponent(component: Component): GameObject {
    const componentName = component.constructor.name;

    // 이미 존재하는 컴포넌트는 교체
    if (this.components.has(componentName)) {
      this.removeComponent(componentName);
    }

    // 컴포넌트 등록
    this.components.set(componentName, component);

    // 업데이트 순서에 추가
    if (!this.componentUpdateOrder.includes(componentName)) {
      this.componentUpdateOrder.push(componentName);
    }

    return this;
  }

  /**
   * 컴포넌트 제거
   */
  public removeComponent(componentName: string): void {
    const component = this.components.get(componentName);

    if (component) {
      component.onDetach();
      this.components.delete(componentName);

      // 업데이트 순서에서 제거
      const index = this.componentUpdateOrder.indexOf(componentName);
      if (index > -1) {
        this.componentUpdateOrder.splice(index, 1);
      }
    }
  }

  /**
   * 컴포넌트 가져오기
   */
  public getComponent<T extends Component>(
    componentType: new (...args: any[]) => T
  ): T | null {
    const componentName = componentType.name;
    return (this.components.get(componentName) as T) || null;
  }

  /**
   * 컴포넌트 존재 여부 확인
   */
  public hasComponent<T extends Component>(
    componentType: new (...args: any[]) => T
  ): boolean {
    const componentName = componentType.name;
    return this.components.has(componentName);
  }

  /**
   * 모든 컴포넌트 가져오기
   */
  public getAllComponents(): Component[] {
    return Array.from(this.components.values());
  }

  /**
   * 업데이트 실행
   * GameMaker의 Step 이벤트와 유사
   */
  public update(deltaTime: number): void {
    if (!this.isActive) return;

    // 업데이트 간격 체크 (Transform 컴포넌트에서 처리됨)

    // Transform 업데이트
    this.transform.update(deltaTime);

    // 컴포넌트 업데이트 (순서대로)
    for (const componentName of this.componentUpdateOrder) {
      const component = this.components.get(componentName);
      if (component && component.isEnabled) {
        component.update(deltaTime);
      }
    }

    // 자식 오브젝트 업데이트
    for (const child of this.children) {
      child.update(deltaTime);
    }
  }

  /**
   * 렌더링 실행
   * GameMaker의 Draw 이벤트와 유사
   */
  public render(renderer: any): void {
    if (!this.isVisible || !this.isActive) return;

    // 컴포넌트 렌더링
    for (const component of this.components.values()) {
      if (component.isEnabled && component.render) {
        component.render(renderer);
      }
    }

    // 자식 오브젝트 렌더링
    for (const child of this.children) {
      child.render(renderer);
    }
  }

  /**
   * 자식 오브젝트 추가
   */
  public addChild(child: GameObject): void {
    if (child.parent === this) return;

    // 기존 부모에서 제거
    if (child.parent) {
      child.parent.removeChild(child);
    }

    child.parent = this;
    this.children.push(child);

    // Transform 업데이트
    child.transform.setParent(this.transform);
  }

  /**
   * 자식 오브젝트 제거
   */
  public removeChild(child: GameObject): void {
    const index = this.children.indexOf(child);
    if (index > -1) {
      this.children.splice(index, 1);
      child.parent = null;
      child.transform.setParent(null);
    }
  }

  /**
   * 모든 자식 오브젝트 가져오기
   */
  public getChildren(): GameObject[] {
    return [...this.children];
  }

  /**
   * 부모 오브젝트 가져오기
   */
  public getParent(): GameObject | null {
    return this.parent;
  }

  /**
   * 루트 오브젝트 찾기
   */
  public getRoot(): GameObject {
    let root = this as GameObject;
    while (root.parent) {
      root = root.parent;
    }
    return root;
  }

  /**
   * 자식 오브젝트 찾기 (이름으로)
   */
  public findChild(name: string): GameObject | null {
    for (const child of this.children) {
      if (child.name === name) {
        return child;
      }
      const found = child.findChild(name);
      if (found) return found;
    }
    return null;
  }

  /**
   * 자식 오브젝트 찾기 (ID로)
   */
  public findChildById(id: string): GameObject | null {
    for (const child of this.children) {
      if (child.id === id) {
        return child;
      }
      const found = child.findChildById(id);
      if (found) return found;
    }
    return null;
  }

  /**
   * 활성화/비활성화
   */
  public setActive(active: boolean): void {
    this.isActive = active;

    // 자식 오브젝트도 함께 설정
    for (const child of this.children) {
      child.setActive(active);
    }
  }

  /**
   * 가시성 설정
   */
  public setVisible(visible: boolean): void {
    this.isVisible = visible;

    // 자식 오브젝트도 함께 설정
    for (const child of this.children) {
      child.setVisible(visible);
    }
  }

  /**
   * 레이어 설정
   */
  public setLayer(layer: number): void {
    this.layer = layer;
  }

  /**
   * 깊이 설정
   */
  public setDepth(depth: number): void {
    this.depth = depth;
  }

  /**
   * 객체 풀링 초기화
   */
  public initializeForPool(): void {
    this.isActive = false;
    this.isVisible = false;

    // Transform 초기화
    this.transform.setPosition(0, 0);
    this.transform.setRotation(0);
    this.transform.setScale(1, 1);

    // 컴포넌트 초기화
    for (const component of this.components.values()) {
      if (component.initializeForPool) {
        component.initializeForPool();
      }
    }
  }

  /**
   * 객체 풀링에서 활성화
   */
  public activateFromPool(): void {
    this.isActive = true;
    this.isVisible = true;

    // 컴포넌트 활성화
    for (const component of this.components.values()) {
      if (component.activateFromPool) {
        component.activateFromPool();
      }
    }
  }

  /**
   * 객체 풀링으로 반환
   */
  public returnToPool(): void {
    this.isActive = false;
    this.isVisible = false;

    // 컴포넌트 비활성화
    for (const component of this.components.values()) {
      if (component.returnToPool) {
        component.returnToPool();
      }
    }
  }

  /**
   * 객체 파괴
   */
  public destroy(): void {
    // 자식 오브젝트 파괴
    for (const child of this.children) {
      child.destroy();
    }

    // 컴포넌트 파괴
    for (const component of this.components.values()) {
      component.onDetach();
    }

    // 부모에서 제거
    if (this.parent) {
      this.parent.removeChild(this);
    }

    // 컴포넌트 정리
    this.components.clear();
    this.componentUpdateOrder = [];
  }

  /**
   * 디버그 정보 출력
   */
  public debugInfo(): string {
    return `GameObject: ${this.name} (ID: ${this.id})
  Active: ${this.isActive}, Visible: ${this.isVisible}
  Layer: ${this.layer}, Depth: ${this.depth}
  Components: ${this.components.size}
  Children: ${this.children.length}
  Position: (${this.transform.position.x.toFixed(2)}, ${this.transform.position.y.toFixed(2)})`;
  }

  /**
   * 이벤트 처리
   */
  public onEvent(event: IEvent): void {
    // 기본 이벤트 처리 로직
    switch (event.type) {
      case EventType.CREATE:
        // 오브젝트 생성 이벤트
        break;
      case EventType.DESTROY:
        // 오브젝트 파괴 이벤트
        break;
      case EventType.STEP:
        // 스텝 이벤트
        break;
      case EventType.DRAW:
        // 드로우 이벤트
        break;
    }
  }
}
