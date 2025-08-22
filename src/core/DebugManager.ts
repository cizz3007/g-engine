/**
 * 디버깅 모드 설정 관리자
 * 환경별 디버그 레벨 조정과 개발자 도구 통합
 */
export interface DebugConfig {
  enabled: boolean;
  level: 'basic' | 'detailed' | 'verbose' | 'expert';
  features: {
    logging: boolean;
    errorTracking: boolean;
    performanceMonitoring: boolean;
    stackTraces: boolean;
    sourceMaps: boolean;
    hotReload: boolean;
    inspector: boolean;
  };
  console: {
    showTimestamps: boolean;
    showCategories: boolean;
    showPerformance: boolean;
    groupLogs: boolean;
  };
  performance: {
    trackMemory: boolean;
    trackCPU: boolean;
    trackFrameTime: boolean;
    trackNetwork: boolean;
    alertThresholds: {
      memory: number;
      cpu: number;
      frameTime: number;
    };
  };
}

export interface DebugStats {
  uptime: number;
  logCount: number;
  errorCount: number;
  performanceIssues: number;
  memoryUsage: any;
  activeFeatures: string[];
}

export class DebugManager {
  private static instance: DebugManager;
  private config: DebugConfig;
  private isInitialized: boolean = false;
  private startTime: number = Date.now();
  private featureFlags: Map<string, boolean> = new Map();

  private constructor() {
    this.config = this.getDefaultConfig();
    this.loadConfigFromEnv();
  }

  public static getInstance(): DebugManager {
    if (!DebugManager.instance) {
      DebugManager.instance = new DebugManager();
    }
    return DebugManager.instance;
  }

  private getDefaultConfig(): DebugConfig {
    return {
      enabled: true,
      level: 'basic',
      features: {
        logging: true,
        errorTracking: true,
        performanceMonitoring: true,
        stackTraces: true,
        sourceMaps: true,
        hotReload: false,
        inspector: false,
      },
      console: {
        showTimestamps: true,
        showCategories: true,
        showPerformance: true,
        groupLogs: true,
      },
      performance: {
        trackMemory: true,
        trackCPU: true,
        trackFrameTime: true,
        trackNetwork: false,
        alertThresholds: {
          memory: 0.8, // 80%
          cpu: 0.9, // 90%
          frameTime: 16.67, // 60fps
        },
      },
    };
  }

  private loadConfigFromEnv(): void {
    // 기본 디버그 설정
    if (process.env['DEBUG_ENABLED'] === 'false') {
      this.config.enabled = false;
    }

    if (process.env['DEBUG_LEVEL']) {
      const level = process.env['DEBUG_LEVEL'] as any;
      if (['basic', 'detailed', 'verbose', 'expert'].includes(level)) {
        this.config.level = level;
      }
    }

    // 기능별 설정
    const loadBooleanFeature = (
      envKey: string,
      configKey: keyof typeof this.config.features
    ) => {
      const value = process.env[envKey];
      if (value !== undefined) {
        this.config.features[configKey] = value === 'true';
      }
    };

    loadBooleanFeature('DEBUG_LOGGING', 'logging');
    loadBooleanFeature('DEBUG_ERROR_TRACKING', 'errorTracking');
    loadBooleanFeature('DEBUG_PERFORMANCE_MONITORING', 'performanceMonitoring');
    loadBooleanFeature('DEBUG_STACK_TRACES', 'stackTraces');
    loadBooleanFeature('DEBUG_SOURCE_MAPS', 'sourceMaps');
    loadBooleanFeature('DEBUG_HOT_RELOAD', 'hotReload');
    loadBooleanFeature('DEBUG_INSPECTOR', 'inspector');

    // 콘솔 설정
    const loadBooleanConsole = (
      envKey: string,
      configKey: keyof typeof this.config.console
    ) => {
      const value = process.env[envKey];
      if (value !== undefined) {
        this.config.console[configKey] = value === 'true';
      }
    };

    loadBooleanConsole('CONSOLE_SHOW_TIMESTAMPS', 'showTimestamps');
    loadBooleanConsole('CONSOLE_SHOW_CATEGORIES', 'showCategories');
    loadBooleanConsole('CONSOLE_SHOW_PERFORMANCE', 'showPerformance');
    loadBooleanConsole('CONSOLE_GROUP_LOGS', 'groupLogs');

    // 성능 모니터링 설정
    const loadBooleanPerformance = (
      envKey: string,
      configKey: keyof typeof this.config.performance
    ) => {
      const value = process.env[envKey];
      if (
        value !== undefined &&
        typeof this.config.performance[configKey] === 'boolean'
      ) {
        (this.config.performance as any)[configKey] = value === 'true';
      }
    };

    loadBooleanPerformance('PERF_TRACK_MEMORY', 'trackMemory');
    loadBooleanPerformance('PERF_TRACK_CPU', 'trackCPU');
    loadBooleanPerformance('PERF_TRACK_FRAME_TIME', 'trackFrameTime');
    loadBooleanPerformance('PERF_TRACK_NETWORK', 'trackNetwork');

    // 임계값 설정
    const memoryThreshold = process.env['PERF_MEMORY_THRESHOLD'];
    if (memoryThreshold) {
      const threshold = parseFloat(memoryThreshold);
      if (threshold > 0 && threshold <= 1) {
        this.config.performance.alertThresholds.memory = threshold;
      }
    }

    const cpuThreshold = process.env['PERF_CPU_THRESHOLD'];
    if (cpuThreshold) {
      const threshold = parseFloat(cpuThreshold);
      if (threshold > 0 && threshold <= 1) {
        this.config.performance.alertThresholds.cpu = threshold;
      }
    }

    const frameTimeThreshold = process.env['PERF_FRAME_TIME_THRESHOLD'];
    if (frameTimeThreshold) {
      const threshold = parseFloat(frameTimeThreshold);
      if (threshold > 0) {
        this.config.performance.alertThresholds.frameTime = threshold;
      }
    }

    // 환경별 설정
    if (process.env['NODE_ENV'] === 'production') {
      this.config.enabled = false;
      this.config.level = 'basic';
      this.config.features.hotReload = false;
      this.config.features.inspector = false;
    }

    if (process.env['NODE_ENV'] === 'development') {
      this.config.level = 'detailed';
      this.config.features.sourceMaps = true;
      this.config.features.stackTraces = true;
    }
  }

  public initialize(): void {
    if (this.isInitialized) return;

    try {
      this.setupConsoleEnhancements();
      this.setupPerformanceAlerts();
      this.setupHotReload();
      this.setupInspector();

      this.isInitialized = true;
      console.log('🔧 Debug Manager initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Debug Manager:', error);
    }
  }

  private setupConsoleEnhancements(): void {
    if (!this.config.console.groupLogs) return;

    // 콘솔 그룹핑 강화
    const originalGroup = console.group;
    const originalGroupEnd = console.groupEnd;

    console.group = function (label: string) {
      originalGroup.call(console, `🔍 ${label}`);
    };

    console.groupEnd = function () {
      originalGroupEnd.call(console);
    };
  }

  private setupPerformanceAlerts(): void {
    if (!this.config.performance.trackMemory) return;

    // 메모리 사용량 모니터링
    if (typeof process !== 'undefined' && process.memoryUsage) {
      setInterval(() => {
        const usage = process.memoryUsage();
        const heapUsed = usage.heapUsed / usage.heapTotal;

        if (heapUsed > this.config.performance.alertThresholds.memory) {
          console.warn(`⚠️ High memory usage: ${(heapUsed * 100).toFixed(1)}%`);
        }
      }, 5000);
    }
  }

  private setupHotReload(): void {
    if (!this.config.features.hotReload) return;

    // 간단한 핫 리로드 (개발 환경에서만)
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', event => {
        if (event.ctrlKey && event.key === 'r') {
          console.log('🔄 Hot reload triggered');
          // 여기에 실제 핫 리로드 로직 구현
        }
      });
    }
  }

  private setupInspector(): void {
    if (!this.config.features.inspector) return;

    // 개발자 도구 통합
    if (typeof window !== 'undefined') {
      (window as any).__G_ENGINE_DEBUG__ = {
        config: this.config,
        getStats: () => this.getStats(),
        getConfig: () => this.getConfig(),
        setConfig: (config: Partial<DebugConfig>) => this.setConfig(config),
        enableFeature: (feature: string) => this.enableFeature(feature),
        disableFeature: (feature: string) => this.disableFeature(feature),
      };
    }
  }

  public setConfig(config: Partial<DebugConfig>): void {
    this.config = { ...this.config, ...config };

    // 설정 변경 후 재초기화
    if (this.isInitialized) {
      this.initialize();
    }
  }

  public getConfig(): DebugConfig {
    return { ...this.config };
  }

  public isEnabled(): boolean {
    return this.config.enabled;
  }

  public isFeatureEnabled(feature: string): boolean {
    return (
      this.config.features[feature as keyof typeof this.config.features] ||
      false
    );
  }

  public enableFeature(feature: string): void {
    if (feature in this.config.features) {
      (this.config.features as any)[feature] = true;
      this.featureFlags.set(feature, true);
    }
  }

  public disableFeature(feature: string): void {
    if (feature in this.config.features) {
      (this.config.features as any)[feature] = false;
      this.featureFlags.set(feature, false);
    }
  }

  public getLevel(): string {
    return this.config.level;
  }

  public shouldLog(level: string): boolean {
    if (!this.config.enabled) return false;

    const levels = ['basic', 'detailed', 'verbose', 'expert'];
    const currentLevel = levels.indexOf(this.config.level);
    const requestedLevel = levels.indexOf(level);

    return requestedLevel <= currentLevel;
  }

  public getConsoleConfig(): any {
    return { ...this.config.console };
  }

  public getPerformanceConfig(): any {
    return { ...this.config.performance };
  }

  public getStats(): DebugStats {
    return {
      uptime: Date.now() - this.startTime,
      logCount: 0, // Logger에서 가져와야 함
      errorCount: 0, // ErrorTracker에서 가져와야 함
      performanceIssues: 0,
      memoryUsage:
        typeof process !== 'undefined' && process.memoryUsage
          ? process.memoryUsage()
          : undefined,
      activeFeatures: Object.entries(this.config.features)
        .filter(([_, enabled]) => enabled)
        .map(([feature]) => feature),
    };
  }

  public exportConfig(): string {
    return JSON.stringify(
      {
        config: this.config,
        stats: this.getStats(),
        featureFlags: Object.fromEntries(this.featureFlags),
        timestamp: new Date().toISOString(),
      },
      null,
      2
    );
  }

  public resetConfig(): void {
    this.config = this.getDefaultConfig();
    this.loadConfigFromEnv();
    this.featureFlags.clear();

    if (this.isInitialized) {
      this.initialize();
    }
  }

  public getDebugInfo(): any {
    return {
      version: '1.0.0',
      environment: process.env['NODE_ENV'] || 'unknown',
      platform: typeof window !== 'undefined' ? 'browser' : 'node',
      config: this.config,
      stats: this.getStats(),
      features: this.config.features,
      console: this.config.console,
      performance: this.config.performance,
    };
  }

  public createDebugReport(): any {
    return {
      timestamp: new Date().toISOString(),
      session: {
        startTime: this.startTime,
        uptime: Date.now() - this.startTime,
      },
      config: this.config,
      stats: this.getStats(),
      environment: {
        nodeEnv: process.env['NODE_ENV'],
        platform: typeof window !== 'undefined' ? 'browser' : 'node',
        userAgent:
          typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
      },
    };
  }
}

// 편의 함수들
export const debugManager = DebugManager.getInstance();

export function isDebugEnabled(): boolean {
  return debugManager.isEnabled();
}

export function isFeatureEnabled(feature: string): boolean {
  return debugManager.isFeatureEnabled(feature);
}

export function shouldLog(level: string): boolean {
  return debugManager.shouldLog(level);
}

export function getDebugConfig(): DebugConfig {
  return debugManager.getConfig();
}
