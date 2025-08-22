/**
 * 리소스 관리 시스템
 * 게임 리소스(이미지, 사운드, 데이터 등)를 효율적으로 관리
 * GameMaker의 resource system을 참고하여 설계
 */
export class ResourceManager {
  private resources: Map<string, Resource> = new Map();
  private resourceTypes: Map<string, ResourceType> = new Map();
  private loadingQueue: Map<string, Promise<Resource>> = new Map();
  private loadedResources: Set<string> = new Set();
  private failedResources: Set<string> = new Set();

  // 리소스 풀링
  private resourcePools: Map<string, Resource[]> = new Map();
  private maxPoolSize: number = 10;

  // 메모리 관리
  private maxMemoryUsage: number = 100 * 1024 * 1024; // 100MB
  private currentMemoryUsage: number = 0;

  constructor() {
    this.initializeResourceTypes();
  }

  /**
   * 지원하는 리소스 타입 초기화
   */
  private initializeResourceTypes(): void {
    this.resourceTypes.set('image', {
      extensions: ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
      loader: this.loadImage.bind(this),
      unloader: this.unloadImage.bind(this),
    });

    this.resourceTypes.set('audio', {
      extensions: ['.mp3', '.wav', '.ogg', '.m4a'],
      loader: this.loadAudio.bind(this),
      unloader: this.unloadAudio.bind(this),
    });

    this.resourceTypes.set('json', {
      extensions: ['.json'],
      loader: this.loadJSON.bind(this),
      unloader: this.unloadJSON.bind(this),
    });

    this.resourceTypes.set('text', {
      extensions: ['.txt', '.xml', '.csv'],
      loader: this.loadText.bind(this),
      unloader: this.unloadText.bind(this),
    });
  }

  /**
   * 리소스 로드
   */
  public async loadResource(
    path: string,
    type?: string
  ): Promise<Resource | null> {
    // 이미 로드된 리소스인지 확인
    if (this.loadedResources.has(path)) {
      return this.resources.get(path) || null;
    }

    // 이미 로딩 중인 리소스인지 확인
    if (this.loadingQueue.has(path)) {
      return this.loadingQueue.get(path) || null;
    }

    // 실패한 리소스인지 확인
    if (this.failedResources.has(path)) {
      return null;
    }

    // 리소스 타입 자동 감지
    if (!type) {
      type = this.detectResourceType(path);
    }

    if (!type || !this.resourceTypes.has(type)) {
      console.error(`Unsupported resource type for: ${path}`);
      this.failedResources.add(path);
      return null;
    }

    // 로딩 큐에 추가
    const loadPromise = this.loadResourceInternal(path, type);
    this.loadingQueue.set(path, loadPromise);

    try {
      const resource = await loadPromise;
      this.loadedResources.add(path);
      this.loadingQueue.delete(path);
      return resource;
    } catch (error) {
      console.error(`Failed to load resource: ${path}`, error);
      this.failedResources.add(path);
      this.loadingQueue.delete(path);
      return null;
    }
  }

  /**
   * 내부 리소스 로드
   */
  private async loadResourceInternal(
    path: string,
    type: string
  ): Promise<Resource> {
    const resourceType = this.resourceTypes.get(type)!;
    const data = await resourceType.loader(path);

    const resource: Resource = {
      id: this.generateResourceId(path),
      path,
      type,
      data,
      size: this.calculateResourceSize(data),
      loadTime: Date.now(),
      lastAccessTime: Date.now(),
    };

    this.resources.set(path, resource);
    this.currentMemoryUsage += resource.size;

    // 메모리 사용량 체크
    this.checkMemoryUsage();

    console.log(`📦 Resource loaded: ${path} (${type})`);
    return resource;
  }

  /**
   * 리소스 타입 자동 감지
   */
  private detectResourceType(path: string): string | undefined {
    const extension = path.toLowerCase().substring(path.lastIndexOf('.'));

    for (const [type, resourceType] of this.resourceTypes.entries()) {
      if (resourceType.extensions.includes(extension)) {
        return type;
      }
    }

    return undefined;
  }

  /**
   * 이미지 로더
   */
  private async loadImage(path: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${path}`));
      img.src = path;
    });
  }

  /**
   * 오디오 로더
   */
  private async loadAudio(path: string): Promise<ArrayBuffer> {
    const response = await fetch(path);
    if (!response.ok) {
      throw new Error(`Failed to fetch audio: ${path}`);
    }
    return response.arrayBuffer();
  }

  /**
   * JSON 로더
   */
  private async loadJSON(path: string): Promise<any> {
    const response = await fetch(path);
    if (!response.ok) {
      throw new Error(`Failed to fetch JSON: ${path}`);
    }
    return response.json();
  }

  /**
   * 텍스트 로더
   */
  private async loadText(path: string): Promise<string> {
    const response = await fetch(path);
    if (!response.ok) {
      throw new Error(`Failed to fetch text: ${path}`);
    }
    return response.text();
  }

  /**
   * 이미지 언로더
   */
  private unloadImage(data: HTMLImageElement): void {
    // 이미지 메모리 해제
    data.src = '';
  }

  /**
   * 오디오 언로더
   */
  private unloadAudio(_data: ArrayBuffer): void {
    // ArrayBuffer는 가비지 컬렉션이 자동으로 처리
  }

  /**
   * JSON 언로더
   */
  private unloadJSON(_data: any): void {
    // JSON 데이터는 가비지 컬렉션이 자동으로 처리
  }

  /**
   * 텍스트 언로더
   */
  private unloadText(_data: string): void {
    // 문자열은 가비지 컬렉션이 자동으로 처리
  }

  /**
   * 리소스 가져오기
   */
  public getResource(path: string): Resource | null {
    const resource = this.resources.get(path);
    if (resource) {
      resource.lastAccessTime = Date.now();
    }
    return resource || null;
  }

  /**
   * 리소스 존재 여부 확인
   */
  public hasResource(path: string): boolean {
    return this.loadedResources.has(path);
  }

  /**
   * 리소스 언로드
   */
  public unloadResource(path: string): boolean {
    const resource = this.resources.get(path);
    if (!resource) return false;

    const resourceType = this.resourceTypes.get(resource.type);
    if (resourceType && resourceType.unloader) {
      resourceType.unloader(resource.data);
    }

    this.currentMemoryUsage -= resource.size;
    this.resources.delete(path);
    this.loadedResources.delete(path);

    console.log(`🗑️ Resource unloaded: ${path}`);
    return true;
  }

  /**
   * 모든 리소스 언로드
   */
  public unloadAllResources(): void {
    for (const path of this.loadedResources) {
      this.unloadResource(path);
    }

    this.resources.clear();
    this.loadedResources.clear();
    this.failedResources.clear();
    this.loadingQueue.clear();
    this.currentMemoryUsage = 0;

    console.log('🗑️ All resources unloaded');
  }

  /**
   * 리소스 풀에서 가져오기
   */
  public getResourceFromPool(type: string): Resource | null {
    const pool = this.resourcePools.get(type);
    if (pool && pool.length > 0) {
      return pool.pop() || null;
    }
    return null;
  }

  /**
   * 리소스를 풀로 반환
   */
  public returnResourceToPool(resource: Resource): void {
    const pool = this.resourcePools.get(resource.type) || [];

    if (pool.length < this.maxPoolSize) {
      pool.push(resource);
      this.resourcePools.set(resource.type, pool);
    }
  }

  /**
   * 메모리 사용량 체크
   */
  private checkMemoryUsage(): void {
    if (this.currentMemoryUsage > this.maxMemoryUsage) {
      this.cleanupUnusedResources();
    }
  }

  /**
   * 사용하지 않는 리소스 정리
   */
  private cleanupUnusedResources(): void {
    const now = Date.now();
    const unusedThreshold = 5 * 60 * 1000; // 5분

    const unusedResources = Array.from(this.resources.values())
      .filter(resource => now - resource.lastAccessTime > unusedThreshold)
      .sort((a, b) => a.lastAccessTime - b.lastAccessTime);

    // 메모리 사용량이 임계값 아래로 내려갈 때까지 리소스 제거
    for (const resource of unusedResources) {
      if (this.currentMemoryUsage <= this.maxMemoryUsage * 0.8) {
        break;
      }
      this.unloadResource(resource.path);
    }

    if (unusedResources.length > 0) {
      console.log(`🧹 Cleaned up ${unusedResources.length} unused resources`);
    }
  }

  /**
   * 리소스 크기 계산
   */
  private calculateResourceSize(data: any): number {
    if (data instanceof HTMLImageElement) {
      return data.width * data.height * 4; // RGBA
    } else if (data instanceof ArrayBuffer) {
      return data.byteLength;
    } else if (typeof data === 'string') {
      return data.length * 2; // UTF-16
    } else if (typeof data === 'object') {
      return JSON.stringify(data).length * 2;
    }
    return 0;
  }

  /**
   * 리소스 ID 생성
   */
  private generateResourceId(_path: string): string {
    return `res_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 리소스 정보 가져오기
   */
  public getResourceInfo(): any {
    return {
      totalResources: this.resources.size,
      loadedResources: this.loadedResources.size,
      failedResources: this.failedResources.size,
      loadingQueue: this.loadingQueue.size,
      memoryUsage: {
        current: this.currentMemoryUsage,
        max: this.maxMemoryUsage,
        percentage: (this.currentMemoryUsage / this.maxMemoryUsage) * 100,
      },
      resourceTypes: Array.from(this.resourceTypes.keys()),
      pools: Object.fromEntries(
        Array.from(this.resourcePools.entries()).map(([type, pool]) => [
          type,
          pool.length,
        ])
      ),
    };
  }

  /**
   * 리소스 타입별 통계
   */
  public getResourceTypeStats(): any {
    const stats: { [key: string]: number } = {};

    for (const resource of this.resources.values()) {
      stats[resource.type] = (stats[resource.type] || 0) + 1;
    }

    return stats;
  }

  /**
   * 리소스 검색
   */
  public searchResources(query: string): Resource[] {
    return Array.from(this.resources.values()).filter(
      resource =>
        resource.path.toLowerCase().includes(query.toLowerCase()) ||
        resource.type.toLowerCase().includes(query.toLowerCase())
    );
  }

  /**
   * 리소스 미리 로드
   */
  public async preloadResources(paths: string[]): Promise<void> {
    const loadPromises = paths.map(path => this.loadResource(path));
    await Promise.allSettled(loadPromises);
  }

  /**
   * 리소스 로딩 진행률
   */
  public getLoadingProgress(): number {
    if (this.loadingQueue.size === 0) return 100;

    const total = this.loadingQueue.size + this.loadedResources.size;
    return (this.loadedResources.size / total) * 100;
  }

  /**
   * 리소스 매니저 정리
   */
  public dispose(): void {
    this.unloadAllResources();
    this.resourceTypes.clear();
    this.resourcePools.clear();
  }
}

// 리소스 인터페이스
interface Resource {
  id: string;
  path: string;
  type: string;
  data: any;
  size: number;
  loadTime: number;
  lastAccessTime: number;
}

// 리소스 타입 인터페이스
interface ResourceType {
  extensions: string[];
  loader: (path: string) => Promise<any>;
  unloader: (data: any) => void;
}
