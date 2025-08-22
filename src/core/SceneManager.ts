import { Component } from './Component';
import { GameObject } from './GameObject';

/**
 * 씬 관리 시스템
 * GameMaker의 room 시스템을 참고하여 설계
 * 게임 오브젝트의 효율적인 관리와 업데이트
 */
export class SceneManager {
  private currentScene: Scene | null = null;
  private scenes: Map<string, Scene> = new Map();
  private activeGameObjects: GameObject[] = [];
  private inactiveGameObjects: GameObject[] = [];

  // 성능 최적화
  private spatialHash: Map<string, GameObject[]> = new Map();
  private spatialHashSize: number = 100; // 공간 해시 크기

  constructor() {
    // 기본 씬 생성
    this.createScene('default');
    this.setCurrentScene('default');
  }

  /**
   * 새 씬 생성
   */
  public createScene(name: string): Scene {
    const scene = new Scene(name);
    this.scenes.set(name, scene);
    return scene;
  }

  /**
   * 현재 씬 설정
   */
  public setCurrentScene(name: string): boolean {
    const scene = this.scenes.get(name);
    if (!scene) {
      console.warn(`Scene '${name}' not found`);
      return false;
    }

    // 이전 씬 정리
    if (this.currentScene) {
      this.currentScene.onExit();
    }

    this.currentScene = scene;
    this.currentScene.onEnter();

    // 활성 오브젝트 목록 업데이트
    this.updateActiveGameObjects();

    console.log(`🎬 Scene '${name}'으로 전환되었습니다`);
    return true;
  }

  /**
   * 현재 씬 가져오기
   */
  public getCurrentScene(): Scene | null {
    return this.currentScene;
  }

  /**
   * 게임 오브젝트를 현재 씬에 추가
   */
  public addGameObject(gameObject: GameObject): void {
    if (!this.currentScene) {
      console.warn('No active scene');
      return;
    }

    this.currentScene.addGameObject(gameObject);
    this.updateActiveGameObjects();
    this.updateSpatialHash(gameObject);
  }

  /**
   * 게임 오브젝트를 현재 씬에서 제거
   */
  public removeGameObject(gameObject: GameObject): void {
    if (!this.currentScene) return;

    this.currentScene.removeGameObject(gameObject);
    this.updateActiveGameObjects();
    this.removeFromSpatialHash(gameObject);
  }

  /**
   * 활성 게임 오브젝트 목록 업데이트
   */
  private updateActiveGameObjects(): void {
    if (!this.currentScene) return;

    this.activeGameObjects = this.currentScene.getActiveGameObjects();
    this.inactiveGameObjects = this.currentScene.getInactiveGameObjects();
  }

  /**
   * 현재 씬의 모든 게임 오브젝트 업데이트
   */
  public update(deltaTime: number): void {
    if (!this.currentScene) return;

    // 활성 오브젝트만 업데이트
    for (const gameObject of this.activeGameObjects) {
      if (gameObject.isActive) {
        gameObject.update(deltaTime);
      }
    }

    // 공간 해시 업데이트 완료
  }

  /**
   * 현재 씬의 모든 게임 오브젝트 렌더링
   */
  public render(renderer: any): void {
    if (!this.currentScene) return;

    // 레이어별로 정렬하여 렌더링
    const sortedObjects = this.activeGameObjects
      .filter(obj => obj.isVisible && obj.isActive)
      .sort((a, b) => {
        // 레이어 우선, 그 다음 깊이
        if (a.layer !== b.layer) {
          return a.layer - b.layer;
        }
        return a.depth - b.depth;
      });

    for (const gameObject of sortedObjects) {
      gameObject.render(renderer);
    }
  }

  /**
   * 공간 해시 업데이트 (충돌 감지 최적화)
   */
  private updateSpatialHash(gameObject: GameObject): void {
    const position = gameObject.transform.getWorldPosition();
    const hashX = Math.floor(position.x / this.spatialHashSize);
    const hashY = Math.floor(position.y / this.spatialHashSize);
    const hashKey = `${hashX},${hashY}`;

    if (!this.spatialHash.has(hashKey)) {
      this.spatialHash.set(hashKey, []);
    }

    const objectsInCell = this.spatialHash.get(hashKey)!;
    if (!objectsInCell.includes(gameObject)) {
      objectsInCell.push(gameObject);
    }
  }

  /**
   * 공간 해시에서 오브젝트 제거
   */
  private removeFromSpatialHash(gameObject: GameObject): void {
    for (const [key, objects] of this.spatialHash.entries()) {
      const index = objects.indexOf(gameObject);
      if (index > -1) {
        objects.splice(index, 1);
        if (objects.length === 0) {
          this.spatialHash.delete(key);
        }
        break;
      }
    }
  }

  /**
   * 특정 영역의 게임 오브젝트들 가져오기 (공간 해시 활용)
   */
  public getGameObjectsInArea(
    x: number,
    y: number,
    width: number,
    height: number
  ): GameObject[] {
    const result: GameObject[] = [];
    const startX = Math.floor(x / this.spatialHashSize);
    const startY = Math.floor(y / this.spatialHashSize);
    const endX = Math.floor((x + width) / this.spatialHashSize);
    const endY = Math.floor((y + height) / this.spatialHashSize);

    for (let hashX = startX; hashX <= endX; hashX++) {
      for (let hashY = startY; hashY <= endY; hashY++) {
        const hashKey = `${hashX},${hashY}`;
        const objectsInCell = this.spatialHash.get(hashKey);
        if (objectsInCell) {
          for (const obj of objectsInCell) {
            if (obj.isActive && this.isObjectInArea(obj, x, y, width, height)) {
              result.push(obj);
            }
          }
        }
      }
    }

    return result;
  }

  /**
   * 오브젝트가 특정 영역에 있는지 확인
   */
  private isObjectInArea(
    gameObject: GameObject,
    x: number,
    y: number,
    width: number,
    height: number
  ): boolean {
    const position = gameObject.transform.getWorldPosition();
    return (
      position.x >= x &&
      position.x <= x + width &&
      position.y >= y &&
      position.y <= y + height
    );
  }

  /**
   * 이름으로 게임 오브젝트 찾기
   */
  public findGameObjectByName(name: string): GameObject | null {
    if (!this.currentScene) return null;
    return this.currentScene.findGameObjectByName(name);
  }

  /**
   * ID로 게임 오브젝트 찾기
   */
  public findGameObjectById(id: string): GameObject | null {
    if (!this.currentScene) return null;
    return this.currentScene.findGameObjectById(id);
  }

  /**
   * 모든 활성 게임 오브젝트 가져오기
   */
  public getActiveGameObjects(): GameObject[] {
    return [...this.activeGameObjects];
  }

  /**
   * 특정 컴포넌트를 가진 게임 오브젝트들 찾기
   */
  public findGameObjectsWithComponent<T extends Component>(
    componentType: new (...args: any[]) => T
  ): GameObject[] {
    return this.activeGameObjects.filter(obj =>
      obj.hasComponent(componentType)
    );
  }

  /**
   * 씬 정보 가져오기
   */
  public getSceneInfo(): any {
    if (!this.currentScene) return null;

    return {
      name: this.currentScene.name,
      activeObjects: this.activeGameObjects.length,
      inactiveObjects: this.inactiveGameObjects.length,
      totalObjects:
        this.activeGameObjects.length + this.inactiveGameObjects.length,
      spatialHashCells: this.spatialHash.size,
    };
  }

  /**
   * 씬 정리
   */
  public clearCurrentScene(): void {
    if (!this.currentScene) return;

    // 모든 게임 오브젝트 파괴
    for (const gameObject of this.activeGameObjects) {
      gameObject.destroy();
    }

    this.activeGameObjects = [];
    this.inactiveGameObjects = [];
    this.spatialHash.clear();

    console.log(`🧹 Scene '${this.currentScene.name}'이 정리되었습니다`);
  }
}

/**
 * 개별 씬 클래스
 */
class Scene {
  public name: string;
  private gameObjects: GameObject[] = [];
  private gameObjectMap: Map<string, GameObject> = new Map();

  constructor(name: string) {
    this.name = name;
  }

  /**
   * 씬 진입 시 호출
   */
  public onEnter(): void {
    console.log(`🎬 Scene '${this.name}'에 진입했습니다`);
  }

  /**
   * 씬 종료 시 호출
   */
  public onExit(): void {
    console.log(`🎬 Scene '${this.name}'에서 종료했습니다`);
  }

  /**
   * 게임 오브젝트 추가
   */
  public addGameObject(gameObject: GameObject): void {
    this.gameObjects.push(gameObject);
    this.gameObjectMap.set(gameObject.id, gameObject);
  }

  /**
   * 게임 오브젝트 제거
   */
  public removeGameObject(gameObject: GameObject): void {
    const index = this.gameObjects.indexOf(gameObject);
    if (index > -1) {
      this.gameObjects.splice(index, 1);
    }
    this.gameObjectMap.delete(gameObject.id);
  }

  /**
   * 활성 게임 오브젝트들 가져오기
   */
  public getActiveGameObjects(): GameObject[] {
    return this.gameObjects.filter(obj => obj.isActive);
  }

  /**
   * 비활성 게임 오브젝트들 가져오기
   */
  public getInactiveGameObjects(): GameObject[] {
    return this.gameObjects.filter(obj => !obj.isActive);
  }

  /**
   * 이름으로 게임 오브젝트 찾기
   */
  public findGameObjectByName(name: string): GameObject | null {
    return this.gameObjects.find(obj => obj.name === name) || null;
  }

  /**
   * ID로 게임 오브젝트 찾기
   */
  public findGameObjectById(id: string): GameObject | null {
    return this.gameObjectMap.get(id) || null;
  }

  /**
   * 모든 게임 오브젝트 가져오기
   */
  public getAllGameObjects(): GameObject[] {
    return [...this.gameObjects];
  }

  /**
   * 씬 정보
   */
  public getInfo(): any {
    return {
      name: this.name,
      totalObjects: this.gameObjects.length,
      activeObjects: this.getActiveGameObjects().length,
      inactiveObjects: this.getInactiveGameObjects().length,
    };
  }
}
