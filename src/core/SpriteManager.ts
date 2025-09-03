import { Vector2 } from '../math/Vector2';

import { Sprite, Animation } from './Sprite';

/**
 * 스프라이트 리소스 정보
 */
export interface SpriteResource {
  id: string;
  name: string;
  path: string;
  width: number;
  height: number;
  loaded: boolean;
  sprite: Sprite;
}

/**
 * 스프라이트 시트 정보
 */
export interface SpriteSheet {
  id: string;
  name: string;
  path: string;
  tileWidth: number;
  tileHeight: number;
  columns: number;
  rows: number;
  loaded: boolean;
  sprite: Sprite;
}

/**
 * 스프라이트 매니저
 * 리소스 관리, 메모리 최적화, 스프라이트 풀링
 */
export class SpriteManager {
  private static instance: SpriteManager;
  
  // 리소스 관리
  private sprites: Map<string, SpriteResource> = new Map();
  private spriteSheets: Map<string, SpriteSheet> = new Map();
  private loadedImages: Map<string, HTMLImageElement> = new Map();
  
  // 메모리 최적화
  private spritePool: Map<string, Sprite[]> = new Map();
  private maxPoolSize: number = 100;
  private unusedSprites: Set<string> = new Set();
  
  // 성능 모니터링
  private totalSprites: number = 0;
  private activeSprites: number = 0;
  private memoryUsage: number = 0;

  private constructor() {}

  /**
   * 싱글톤 인스턴스 반환
   */
  public static getInstance(): SpriteManager {
    if (!SpriteManager.instance) {
      SpriteManager.instance = new SpriteManager();
    }
    return SpriteManager.instance;
  }

  /**
   * 스프라이트 로드
   */
  public async loadSprite(id: string, path: string, name?: string): Promise<Sprite> {
    // 이미 로드된 경우 반환
    if (this.sprites.has(id)) {
      return this.sprites.get(id)!.sprite;
    }

    try {
      const sprite = new Sprite();
      await sprite.loadImage(path);
      
      const resource: SpriteResource = {
        id,
        name: name || id,
        path,
        width: sprite['image']?.width || 0,
        height: sprite['image']?.height || 0,
        loaded: true,
        sprite
      };
      
      this.sprites.set(id, resource);
      this.totalSprites++;
      
      return sprite;
    } catch (error) {
      console.error(`Failed to load sprite: ${path}`, error);
      throw error;
    }
  }

  /**
   * 스프라이트 시트 로드
   */
  public async loadSpriteSheet(
    id: string, 
    path: string, 
    tileWidth: number, 
    tileHeight: number,
    name?: string
  ): Promise<SpriteSheet> {
    // 이미 로드된 경우 반환
    if (this.spriteSheets.has(id)) {
      return this.spriteSheets.get(id)!;
    }

    try {
      const sprite = new Sprite();
      await sprite.loadImage(path);
      
      const image = sprite['image'];
      if (!image || !image.loaded) {
        throw new Error('Failed to load sprite sheet image');
      }
      
      const columns = Math.floor(image.width / tileWidth);
      const rows = Math.floor(image.height / tileHeight);
      
      const sheet: SpriteSheet = {
        id,
        name: name || id,
        path,
        tileWidth,
        tileHeight,
        columns,
        rows,
        loaded: true,
        sprite
      };
      
      this.spriteSheets.set(id, sheet);
      
      return sheet;
    } catch (error) {
      console.error(`Failed to load sprite sheet: ${path}`, error);
      throw error;
    }
  }

  /**
   * 스프라이트 시트에서 특정 타일 가져오기
   */
  public getSpriteFromSheet(
    sheetId: string, 
    column: number, 
    row: number
  ): Sprite | null {
    const sheet = this.spriteSheets.get(sheetId);
    if (!sheet || !sheet.loaded) return null;
    
    if (column < 0 || column >= sheet.columns || row < 0 || row >= sheet.rows) {
      return null;
    }
    
    const sprite = new Sprite();
    const x = column * sheet.tileWidth;
    const y = row * sheet.tileHeight;
    
    // 이미지 로드
    sprite.loadImage(sheet.path);
    
    // 소스 사각형 설정
    sprite.setSourceRect(x, y, sheet.tileWidth, sheet.tileHeight);
    
    return sprite;
  }

  /**
   * 스프라이트 시트에서 애니메이션 생성
   */
  public createAnimationFromSheet(
    sheetId: string,
    startColumn: number,
    endColumn: number,
    row: number,
    frameDuration: number = 100,
    loop: boolean = true,
    speed: number = 1.0
  ): Animation | null {
    const sheet = this.spriteSheets.get(sheetId);
    if (!sheet || !sheet.loaded) return null;
    
    if (startColumn < 0 || endColumn >= sheet.columns || row < 0 || row >= sheet.rows) {
      return null;
    }
    
    const frames = [];
    for (let col = startColumn; col <= endColumn; col++) {
      frames.push({
        x: col * sheet.tileWidth,
        y: row * sheet.tileHeight,
        width: sheet.tileWidth,
        height: sheet.tileHeight,
        duration: frameDuration
      });
    }
    
    return {
      name: `${sheetId}_${startColumn}_${endColumn}_${row}`,
      frames,
      loop,
      speed
    };
  }

  /**
   * 스프라이트 풀에서 가져오기
   */
  public getSpriteFromPool(id: string): Sprite | null {
    const pool = this.spritePool.get(id);
    if (pool && pool.length > 0) {
      const sprite = pool.pop()!;
      this.activeSprites++;
      // Sprite 클래스에 id 속성이 없으므로 풀 ID를 사용
      this.unusedSprites.delete(id);
      return sprite;
    }
    
    // 풀에 없으면 새로 생성
    const resource = this.sprites.get(id);
    if (resource) {
      const sprite = resource.sprite.clone();
      this.activeSprites++;
      return sprite;
    }
    
    return null;
  }

  /**
   * 스프라이트를 풀에 반환
   */
  public returnSpriteToPool(sprite: Sprite, id: string): void {
    if (!sprite) return;
    
    // 스프라이트 초기화
    sprite.stopAnimation();
    sprite.alpha = 1.0;
    sprite.rotation = 0;
    sprite.scale = new Vector2(1, 1);
    sprite.flipX = false;
    sprite.flipY = false;
    
    // 풀에 추가
    if (!this.spritePool.has(id)) {
      this.spritePool.set(id, []);
    }
    
    const pool = this.spritePool.get(id)!;
    if (pool.length < this.maxPoolSize) {
      pool.push(sprite);
      this.activeSprites--;
      this.unusedSprites.add(id);
    }
  }

  /**
   * 스프라이트 제거
   */
  public unloadSprite(id: string): void {
    const resource = this.sprites.get(id);
    if (resource) {
      resource.sprite.onDestroy();
      this.sprites.delete(id);
      this.totalSprites--;
    }
    
    // 풀에서도 제거
    this.spritePool.delete(id);
  }

  /**
   * 모든 스프라이트 제거
   */
  public unloadAll(): void {
    this.sprites.forEach(resource => {
      resource.sprite.onDestroy();
    });
    
    this.sprites.clear();
    this.spriteSheets.clear();
    this.spritePool.clear();
    this.loadedImages.clear();
    
    this.totalSprites = 0;
    this.activeSprites = 0;
    this.memoryUsage = 0;
  }

  /**
   * 메모리 최적화
   */
  public optimizeMemory(): void {
    // 사용되지 않는 스프라이트 정리
    this.unusedSprites.forEach(id => {
      const pool = this.spritePool.get(id);
      if (pool && pool.length > this.maxPoolSize * 0.5) {
        const excess = pool.splice(this.maxPoolSize * 0.5);
        excess.forEach(sprite => {
          sprite.onDestroy();
        });
      }
    });
    
    // 메모리 사용량 계산
    this.calculateMemoryUsage();
  }

  /**
   * 메모리 사용량 계산
   */
  private calculateMemoryUsage(): void {
    let totalMemory = 0;
    
    this.sprites.forEach(resource => {
      if (resource.sprite['image']) {
        const image = resource.sprite['image'];
        totalMemory += (image.width * image.height * 4); // RGBA
      }
    });
    
    this.memoryUsage = totalMemory;
  }

  /**
   * 스프라이트 정보 가져오기
   */
  public getSpriteInfo(id: string): SpriteResource | null {
    return this.sprites.get(id) || null;
  }

  /**
   * 모든 스프라이트 ID 목록
   */
  public getAllSpriteIds(): string[] {
    return Array.from(this.sprites.keys());
  }

  /**
   * 스프라이트 시트 정보 가져오기
   */
  public getSpriteSheetInfo(id: string): SpriteSheet | null {
    return this.spriteSheets.get(id) || null;
  }

  /**
   * 모든 스프라이트 시트 ID 목록
   */
  public getAllSpriteSheetIds(): string[] {
    return Array.from(this.spriteSheets.keys());
  }

  /**
   * 성능 통계 가져오기
   */
  public getStats(): {
    totalSprites: number;
    activeSprites: number;
    memoryUsage: number;
    poolSizes: Record<string, number>;
  } {
    const poolSizes: Record<string, number> = {};
    this.spritePool.forEach((pool, id) => {
      poolSizes[id] = pool.length;
    });
    
    return {
      totalSprites: this.totalSprites,
      activeSprites: this.activeSprites,
      memoryUsage: this.memoryUsage,
      poolSizes
    };
  }

  /**
   * 스프라이트 검색
   */
  public searchSprites(query: string): SpriteResource[] {
    const results: SpriteResource[] = [];
    const lowerQuery = query.toLowerCase();
    
    this.sprites.forEach(resource => {
      if (resource.name.toLowerCase().includes(lowerQuery) || 
          resource.id.toLowerCase().includes(lowerQuery)) {
        results.push(resource);
      }
    });
    
    return results;
  }

  /**
   * 스프라이트 시트 검색
   */
  public searchSpriteSheets(query: string): SpriteSheet[] {
    const results: SpriteSheet[] = [];
    const lowerQuery = query.toLowerCase();
    
    this.spriteSheets.forEach(sheet => {
      if (sheet.name.toLowerCase().includes(lowerQuery) || 
          sheet.id.toLowerCase().includes(lowerQuery)) {
        results.push(sheet);
      }
    });
    
    return results;
  }
}
