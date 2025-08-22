import { Vector2 } from '../math/Vector2';

import {
  EventManager,
  EventType,
  IEvent,
  IEventListener,
} from './EventManager';
import { GameObject } from './GameObject';

/**
 * 레이어 타입을 정의합니다
 */
export enum LayerType {
  BACKGROUND = 'background', // 배경 레이어
  TILE = 'tile', // 타일 레이어
  OBJECT = 'object', // 오브젝트 레이어
  INSTANCE = 'instance', // 인스턴스 레이어
  UI = 'ui', // UI 레이어
  SOUND = 'sound', // 사운드 레이어
  DEBUG = 'debug', // 디버그 레이어
}

/**
 * 레이어 상태를 정의합니다
 */
export interface LayerState {
  id: string;
  name: string;
  type: LayerType;
  priority: number;
  isVisible: boolean;
  isActive: boolean;
  opacity: number;
  position: Vector2;
  scale: Vector2;
  rotation: number;
  gameObjects: Set<GameObject>;
  childLayers: Set<Layer>;
  parentLayer: Layer | null;
}

/**
 * 레이어 클래스
 */
export class Layer implements IEventListener {
  private _id: string;
  private _name: string;
  private _type: LayerType;
  private _priority: number;
  private _isVisible: boolean;
  private _isActive: boolean;
  private _opacity: number;
  private _position: Vector2;
  private _scale: Vector2;
  private _rotation: number;
  private _gameObjects: Set<GameObject>;
  private _childLayers: Set<Layer>;
  private _parentLayer: Layer | null;
  private _eventManager: EventManager;

  constructor(
    id: string,
    name: string,
    type: LayerType = LayerType.OBJECT,
    priority: number = 0
  ) {
    this._id = id;
    this._name = name;
    this._type = type;
    this._priority = priority;
    this._isVisible = true;
    this._isActive = true;
    this._opacity = 1.0;
    this._position = new Vector2(0, 0);
    this._scale = new Vector2(1, 1);
    this._rotation = 0;
    this._gameObjects = new Set();
    this._childLayers = new Set();
    this._parentLayer = null;
    this._eventManager = EventManager.getInstance();

    // 이벤트 리스너로 등록
    this._eventManager.addEventListener(EventType.CREATE, this);
    this._eventManager.addEventListener(EventType.DESTROY, this);
    this._eventManager.addEventListener(EventType.STEP, this);
    this._eventManager.addEventListener(EventType.DRAW, this);
  }

  // Getters
  get id(): string {
    return this._id;
  }
  get name(): string {
    return this._name;
  }
  get type(): LayerType {
    return this._type;
  }
  get priority(): number {
    return this._priority;
  }
  get isVisible(): boolean {
    return this._isVisible;
  }
  get isActive(): boolean {
    return this._isActive;
  }
  get opacity(): number {
    return this._opacity;
  }
  get position(): Vector2 {
    return this._position;
  }
  get scale(): Vector2 {
    return this._scale;
  }
  get rotation(): number {
    return this._rotation;
  }
  get gameObjects(): Set<GameObject> {
    return this._gameObjects;
  }
  get childLayers(): Set<Layer> {
    return this._childLayers;
  }
  get parentLayer(): Layer | null {
    return this._parentLayer;
  }

  // Setters
  set priority(value: number) {
    this._priority = value;
  }
  set isVisible(value: boolean) {
    this._isVisible = value;
  }
  set isActive(value: boolean) {
    this._isActive = value;
  }
  set opacity(value: number) {
    this._opacity = Math.max(0, Math.min(1, value));
  }
  set position(value: Vector2) {
    this._position = value;
  }
  set scale(value: Vector2) {
    this._scale = value;
  }
  set rotation(value: number) {
    this._rotation = value;
  }

  /**
   * 게임 오브젝트를 레이어에 추가합니다
   */
  public addGameObject(gameObject: GameObject): void {
    if (!this._gameObjects.has(gameObject)) {
      this._gameObjects.add(gameObject);
      this._eventManager.emitEvent({
        type: EventType.CUSTOM,
        target: this,
        data: { action: 'gameObjectAdded', gameObject },
        timestamp: Date.now(),
      });
    }
  }

  /**
   * 게임 오브젝트를 레이어에서 제거합니다
   */
  public removeGameObject(gameObject: GameObject): void {
    if (this._gameObjects.has(gameObject)) {
      this._gameObjects.delete(gameObject);
      this._eventManager.emitEvent({
        type: EventType.CUSTOM,
        target: this,
        data: { action: 'gameObjectRemoved', gameObject },
        timestamp: Date.now(),
      });
    }
  }

  /**
   * 자식 레이어를 추가합니다
   */
  public addChildLayer(childLayer: Layer): void {
    if (!this._childLayers.has(childLayer)) {
      this._childLayers.add(childLayer);
      childLayer._parentLayer = this;
      this._eventManager.emitEvent({
        type: EventType.CUSTOM,
        target: this,
        data: { action: 'childLayerAdded', childLayer },
        timestamp: Date.now(),
      });
    }
  }

  /**
   * 자식 레이어를 제거합니다
   */
  public removeChildLayer(childLayer: Layer): void {
    if (this._childLayers.has(childLayer)) {
      this._childLayers.delete(childLayer);
      childLayer._parentLayer = null;
      this._eventManager.emitEvent({
        type: EventType.CUSTOM,
        target: this,
        data: { action: 'childLayerRemoved', childLayer },
        timestamp: Date.now(),
      });
    }
  }

  /**
   * 레이어의 모든 게임 오브젝트를 업데이트합니다
   */
  public update(deltaTime: number): void {
    if (!this._isActive) return;

    // 자식 레이어들을 우선순위 순으로 정렬하여 업데이트
    const sortedChildLayers = Array.from(this._childLayers).sort(
      (a, b) => a.priority - b.priority
    );

    for (const childLayer of sortedChildLayers) {
      childLayer.update(deltaTime);
    }

    // 게임 오브젝트들을 업데이트
    for (const gameObject of this._gameObjects) {
      if (gameObject.isActive) {
        gameObject.update(deltaTime);
      }
    }
  }

  /**
   * 레이어의 모든 게임 오브젝트를 렌더링합니다
   */
  public render(context: any): void {
    if (!this._isVisible || this._opacity <= 0) return;

    // 레이어 변환 적용
    context.save();
    context.globalAlpha *= this._opacity;
    context.translate(this._position.x, this._position.y);
    context.scale(this._scale.x, this._scale.y);
    context.rotate(this._rotation);

    // 자식 레이어들을 우선순위 순으로 정렬하여 렌더링
    const sortedChildLayers = Array.from(this._childLayers).sort(
      (a, b) => a.priority - b.priority
    );

    for (const childLayer of sortedChildLayers) {
      childLayer.render(context);
    }

    // 게임 오브젝트들을 렌더링
    for (const gameObject of this._gameObjects) {
      if (gameObject.isVisible) {
        gameObject.render(context);
      }
    }

    context.restore();
  }

  /**
   * 레이어의 상태를 가져옵니다
   */
  public getState(): LayerState {
    return {
      id: this._id,
      name: this._name,
      type: this._type,
      priority: this._priority,
      isVisible: this._isVisible,
      isActive: this._isActive,
      opacity: this._opacity,
      position: this._position.clone(),
      scale: this._scale.clone(),
      rotation: this._rotation,
      gameObjects: new Set(this._gameObjects),
      childLayers: new Set(this._childLayers),
      parentLayer: this._parentLayer,
    };
  }

  /**
   * 레이어를 복제합니다
   */
  public clone(): Layer {
    const clonedLayer = new Layer(
      this._id,
      this._name,
      this._type,
      this._priority
    );
    clonedLayer._isVisible = this._isVisible;
    clonedLayer._isActive = this._isActive;
    clonedLayer._opacity = this._opacity;
    clonedLayer._position = this._position.clone();
    clonedLayer._scale = this._scale.clone();
    clonedLayer._rotation = this._rotation;

    // 게임 오브젝트들은 참조만 복사
    for (const gameObject of this._gameObjects) {
      clonedLayer.addGameObject(gameObject);
    }

    // 자식 레이어들도 복제
    for (const childLayer of this._childLayers) {
      clonedLayer.addChildLayer(childLayer.clone());
    }

    return clonedLayer;
  }

  /**
   * 레이어를 정리합니다
   */
  public destroy(): void {
    // 이벤트 리스너 해제
    this._eventManager.removeEventListener(EventType.CREATE, this);
    this._eventManager.removeEventListener(EventType.DESTROY, this);
    this._eventManager.removeEventListener(EventType.STEP, this);
    this._eventManager.removeEventListener(EventType.DRAW, this);

    // 자식 레이어들 정리
    for (const childLayer of this._childLayers) {
      childLayer.destroy();
    }
    this._childLayers.clear();

    // 게임 오브젝트들 정리
    this._gameObjects.clear();

    // 부모 레이어에서 제거
    if (this._parentLayer) {
      this._parentLayer.removeChildLayer(this);
    }
  }

  // IEventListener 구현
  public onEvent(event: IEvent): void {
    switch (event.type) {
      case EventType.CREATE:
        // 새로 생성된 게임 오브젝트가 이 레이어에 속한다면 추가
        if (event.data?.layerId === this._id) {
          this.addGameObject(event.target);
        }
        break;

      case EventType.DESTROY:
        // 파괴된 게임 오브젝트를 레이어에서 제거
        if (this._gameObjects.has(event.target)) {
          this.removeGameObject(event.target);
        }
        break;

      case EventType.STEP:
        // 스텝 이벤트는 update 메서드에서 처리
        break;

      case EventType.DRAW:
        // 드로우 이벤트는 render 메서드에서 처리
        break;
    }
  }
}

/**
 * 레이어 시스템 관리자
 */
export class LayerSystem implements IEventListener {
  private static instance: LayerSystem;
  private _layers: Map<string, Layer>;
  private _layerOrder: Layer[];
  private _eventManager: EventManager;
  private _defaultLayers: Map<LayerType, Layer>;

  private constructor() {
    this._layers = new Map();
    this._layerOrder = [];
    this._eventManager = EventManager.getInstance();
    this._defaultLayers = new Map();

    // 기본 레이어들을 생성
    this._createDefaultLayers();

    // 이벤트 리스너로 등록
    this._eventManager.addEventListener(EventType.CREATE, this);
    this._eventManager.addEventListener(EventType.DESTROY, this);
  }

  /**
   * 싱글톤 인스턴스를 가져옵니다
   */
  public static getInstance(): LayerSystem {
    if (!LayerSystem.instance) {
      LayerSystem.instance = new LayerSystem();
    }
    return LayerSystem.instance;
  }

  /**
   * 기본 레이어들을 생성합니다
   */
  private _createDefaultLayers(): void {
    const defaultLayerConfigs = [
      { type: LayerType.BACKGROUND, priority: -1000, name: 'Background' },
      { type: LayerType.TILE, priority: -500, name: 'Tile' },
      { type: LayerType.OBJECT, priority: 0, name: 'Object' },
      { type: LayerType.INSTANCE, priority: 100, name: 'Instance' },
      { type: LayerType.UI, priority: 1000, name: 'UI' },
      { type: LayerType.SOUND, priority: 2000, name: 'Sound' },
      { type: LayerType.DEBUG, priority: 3000, name: 'Debug' },
    ];

    for (const config of defaultLayerConfigs) {
      const layer = new Layer(
        `default_${config.type}`,
        config.name,
        config.type,
        config.priority
      );
      this._defaultLayers.set(config.type, layer);
      this.addLayer(layer);
    }
  }

  /**
   * 레이어를 추가합니다
   */
  public addLayer(layer: Layer): void {
    if (!this._layers.has(layer.id)) {
      this._layers.set(layer.id, layer);
      this._updateLayerOrder();

      this._eventManager.emitEvent({
        type: EventType.CUSTOM,
        target: this,
        data: { action: 'layerAdded', layer },
        timestamp: Date.now(),
      });
    }
  }

  /**
   * 레이어를 제거합니다
   */
  public removeLayer(layerId: string): void {
    const layer = this._layers.get(layerId);
    if (layer) {
      this._layers.delete(layerId);
      this._updateLayerOrder();

      this._eventManager.emitEvent({
        type: EventType.CUSTOM,
        target: this,
        data: { action: 'layerRemoved', layer },
        timestamp: Date.now(),
      });
    }
  }

  /**
   * 레이어를 ID로 가져옵니다
   */
  public getLayer(layerId: string): Layer | undefined {
    return this._layers.get(layerId);
  }

  /**
   * 타입별로 레이어를 가져옵니다
   */
  public getLayersByType(type: LayerType): Layer[] {
    return Array.from(this._layers.values())
      .filter(layer => layer.type === type)
      .sort((a, b) => a.priority - b.priority);
  }

  /**
   * 기본 레이어를 가져옵니다
   */
  public getDefaultLayer(type: LayerType): Layer | undefined {
    return this._defaultLayers.get(type);
  }

  /**
   * 모든 레이어를 우선순위 순으로 가져옵니다
   */
  public getAllLayers(): Layer[] {
    return [...this._layerOrder];
  }

  /**
   * 레이어 순서를 업데이트합니다
   */
  private _updateLayerOrder(): void {
    this._layerOrder = Array.from(this._layers.values()).sort(
      (a, b) => a.priority - b.priority
    );
  }

  /**
   * 모든 레이어를 업데이트합니다
   */
  public update(deltaTime: number): void {
    for (const layer of this._layerOrder) {
      layer.update(deltaTime);
    }
  }

  /**
   * 모든 레이어를 렌더링합니다
   */
  public render(context: any): void {
    for (const layer of this._layerOrder) {
      layer.render(context);
    }
  }

  /**
   * 레이어 시스템의 통계를 가져옵니다
   */
  public getStats(): {
    totalLayers: number;
    totalGameObjects: number;
    layerTypes: Record<LayerType, number>;
    memoryUsage: number;
  } {
    const stats = {
      totalLayers: this._layers.size,
      totalGameObjects: 0,
      layerTypes: {} as Record<LayerType, number>,
      memoryUsage: 0,
    };

    for (const layer of this._layers.values()) {
      stats.totalGameObjects += layer.gameObjects.size;
      stats.layerTypes[layer.type] = (stats.layerTypes[layer.type] || 0) + 1;
      stats.memoryUsage += layer.gameObjects.size * 64; // 대략적인 메모리 사용량
    }

    return stats;
  }

  /**
   * 레이어 시스템을 정리합니다
   */
  public destroy(): void {
    // 이벤트 리스너 해제
    this._eventManager.removeEventListener(EventType.CREATE, this);
    this._eventManager.removeEventListener(EventType.DESTROY, this);

    // 모든 레이어 정리
    for (const layer of this._layers.values()) {
      layer.destroy();
    }
    this._layers.clear();
    this._layerOrder = [];
    this._defaultLayers.clear();
  }

  // IEventListener 구현
  public onEvent(event: IEvent): void {
    switch (event.type) {
      case EventType.CREATE:
        // 새로 생성된 게임 오브젝트가 특정 레이어에 속한다면 해당 레이어에 추가
        if (event.data?.layerId) {
          const layer = this.getLayer(event.data.layerId);
          if (layer) {
            layer.addGameObject(event.target);
          }
        }
        break;

      case EventType.DESTROY:
        // 파괴된 게임 오브젝트를 모든 레이어에서 제거
        for (const layer of this._layers.values()) {
          if (layer.gameObjects.has(event.target)) {
            layer.removeGameObject(event.target);
          }
        }
        break;
    }
  }
}
