/**
 * 고급 로깅 시스템
 * 구조화된 로깅, 에러 추적, 디버그 레벨 조정 기능 제공
 */
export enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  DEBUG = 3,
  TRACE = 4,
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  category: string;
  message: string;
  data?: any;
  stack?: string | undefined;
  performance?: {
    memory: NodeJS.MemoryUsage;
    cpu: number;
    frameTime: number;
  };
}

export interface LoggerConfig {
  level: LogLevel;
  enableConsole: boolean;
  enableFile: boolean;
  enablePerformance: boolean;
  maxEntries: number;
  categories: string[];
}

export class Logger {
  private static instance: Logger;
  private config: LoggerConfig;
  private logEntries: LogEntry[] = [];
  private performanceMonitor: any = null;
  private startTime: number = Date.now();

  private constructor() {
    this.config = this.getDefaultConfig();
    this.loadConfigFromEnv();
  }

  public static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  private getDefaultConfig(): LoggerConfig {
    return {
      level: LogLevel.INFO,
      enableConsole: true,
      enableFile: false,
      enablePerformance: true,
      maxEntries: 1000,
      categories: ['engine', 'renderer', 'physics', 'audio', 'input', 'scene'],
    };
  }

  private loadConfigFromEnv(): void {
    // 로그 레벨 설정
    const envLevel = process.env['LOG_LEVEL'];
    if (envLevel) {
      const level = parseInt(envLevel);
      if (level >= 0 && level <= 4) {
        this.config.level = level;
      }
    }

    // 콘솔 로깅 설정
    const enableConsole = process.env['LOG_ENABLE_CONSOLE'];
    if (enableConsole !== undefined) {
      this.config.enableConsole = enableConsole === 'true';
    }

    // 파일 로깅 설정
    const enableFile = process.env['LOG_ENABLE_FILE'];
    if (enableFile !== undefined) {
      this.config.enableFile = enableFile === 'true';
    }

    // 성능 로깅 설정
    const enablePerformance = process.env['LOG_ENABLE_PERFORMANCE'];
    if (enablePerformance !== undefined) {
      this.config.enablePerformance = enablePerformance === 'true';
    }

    // 최대 로그 엔트리 수 설정
    const maxEntries = process.env['LOG_MAX_ENTRIES'];
    if (maxEntries) {
      const max = parseInt(maxEntries);
      if (max > 0) {
        this.config.maxEntries = max;
      }
    }

    // 개발 모드에서는 디버그 레벨로 설정
    if (process.env['NODE_ENV'] === 'development') {
      this.config.level = Math.max(this.config.level, LogLevel.DEBUG);
    }
  }

  public setPerformanceMonitor(monitor: any): void {
    this.performanceMonitor = monitor;
  }

  private getPerformanceData(): any {
    if (!this.config.enablePerformance || !this.performanceMonitor) {
      return undefined;
    }

    try {
      return {
        memory: process.memoryUsage ? process.memoryUsage() : undefined,
        cpu: this.performanceMonitor.getCpuUsage
          ? this.performanceMonitor.getCpuUsage()
          : undefined,
        frameTime: this.performanceMonitor.getLastFrameTime
          ? this.performanceMonitor.getLastFrameTime()
          : undefined,
      };
    } catch (error) {
      return undefined;
    }
  }

  private formatMessage(
    level: LogLevel,
    category: string,
    message: string,
    data?: any
  ): string {
    const levelEmoji = {
      [LogLevel.ERROR]: '❌',
      [LogLevel.WARN]: '⚠️',
      [LogLevel.INFO]: 'ℹ️',
      [LogLevel.DEBUG]: '🐛',
      [LogLevel.TRACE]: '🔍',
    };

    const levelName = LogLevel[level];
    const timestamp = new Date().toISOString();
    const uptime = ((Date.now() - this.startTime) / 1000).toFixed(2);

    let formatted = `${levelEmoji[level]} [${timestamp}] [${uptime}s] [${levelName}] [${category}] ${message}`;

    if (data !== undefined) {
      if (typeof data === 'object') {
        formatted += `\n${JSON.stringify(data, null, 2)}`;
      } else {
        formatted += ` ${data}`;
      }
    }

    return formatted;
  }

  private addLogEntry(
    level: LogLevel,
    category: string,
    message: string,
    data?: any,
    error?: Error
  ): void {
    if (level > this.config.level) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      category,
      message,
      data,
      stack: error?.stack,
      performance: this.getPerformanceData(),
    };

    this.logEntries.push(entry);

    // 최대 로그 엔트리 수 제한
    if (this.logEntries.length > this.config.maxEntries) {
      this.logEntries = this.logEntries.slice(-this.config.maxEntries);
    }

    // 콘솔 출력
    if (this.config.enableConsole) {
      const formattedMessage = this.formatMessage(
        level,
        category,
        message,
        data
      );

      switch (level) {
        case LogLevel.ERROR:
          console.error(formattedMessage);
          if (error?.stack) {
            console.error('Stack trace:', error.stack);
          }
          break;
        case LogLevel.WARN:
          console.warn(formattedMessage);
          break;
        case LogLevel.INFO:
          console.info(formattedMessage);
          break;
        case LogLevel.DEBUG:
          console.debug(formattedMessage);
          break;
        case LogLevel.TRACE:
          console.trace(formattedMessage);
          break;
      }
    }
  }

  public error(
    category: string,
    message: string,
    data?: any,
    error?: Error
  ): void {
    this.addLogEntry(LogLevel.ERROR, category, message, data, error);
  }

  public warn(category: string, message: string, data?: any): void {
    this.addLogEntry(LogLevel.WARN, category, message, data);
  }

  public info(category: string, message: string, data?: any): void {
    this.addLogEntry(LogLevel.INFO, category, message, data);
  }

  public debug(category: string, message: string, data?: any): void {
    this.addLogEntry(LogLevel.DEBUG, category, message, data);
  }

  public trace(category: string, message: string, data?: any): void {
    this.addLogEntry(LogLevel.TRACE, category, message, data);
  }

  public getLogs(
    level?: LogLevel,
    category?: string,
    limit?: number
  ): LogEntry[] {
    let filtered = this.logEntries;

    if (level !== undefined) {
      filtered = filtered.filter(entry => entry.level === level);
    }

    if (category) {
      filtered = filtered.filter(entry => entry.category === category);
    }

    if (limit) {
      filtered = filtered.slice(-limit);
    }

    return filtered;
  }

  public getErrorLogs(): LogEntry[] {
    return this.logEntries.filter(entry => entry.level === LogLevel.ERROR);
  }

  public getPerformanceLogs(): LogEntry[] {
    return this.logEntries.filter(entry => entry.performance !== undefined);
  }

  public clearLogs(): void {
    this.logEntries = [];
  }

  public exportLogs(): string {
    return JSON.stringify(this.logEntries, null, 2);
  }

  public setConfig(config: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...config };
  }

  public getConfig(): LoggerConfig {
    return { ...this.config };
  }

  public getStats(): any {
    const totalLogs = this.logEntries.length;
    const errorCount = this.logEntries.filter(
      entry => entry.level === LogLevel.ERROR
    ).length;
    const warnCount = this.logEntries.filter(
      entry => entry.level === LogLevel.WARN
    ).length;

    const categoryStats: { [key: string]: number } = {};
    this.logEntries.forEach(entry => {
      categoryStats[entry.category] = (categoryStats[entry.category] || 0) + 1;
    });

    return {
      totalLogs,
      errorCount,
      warnCount,
      categoryStats,
      uptime: (Date.now() - this.startTime) / 1000,
      memoryUsage: process.memoryUsage ? process.memoryUsage() : undefined,
    };
  }
}

// 편의 함수들
export const logger = Logger.getInstance();

export function logError(
  category: string,
  message: string,
  data?: any,
  error?: Error
): void {
  logger.error(category, message, data, error);
}

export function logWarn(category: string, message: string, data?: any): void {
  logger.warn(category, message, data);
}

export function logInfo(category: string, message: string, data?: any): void {
  logger.info(category, message, data);
}

export function logDebug(category: string, message: string, data?: any): void {
  logger.debug(category, message, data);
}

export function logTrace(category: string, message: string, data?: any): void {
  logger.trace(category, message, data);
}
