/**
 * 에러 추적 및 디버깅 시스템
 * 에러 발생 시 상세한 정보를 수집하고 분석
 */
export interface ErrorContext {
  timestamp: string;
  error: Error;
  stack: string;
  category: string;
  component: string;
  method: string;
  parameters: any[];
  performance: {
    memory: NodeJS.MemoryUsage;
    cpu: number;
    frameTime: number;
  };
  userAgent?: string | undefined;
  url?: string | undefined;
  sessionId: string;
}

export interface ErrorAnalysis {
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: string;
  frequency: number;
  impact: string;
  suggestions: string[];
  relatedErrors: string[];
}

export class ErrorTracker {
  private static instance: ErrorTracker;
  private errors: ErrorContext[] = [];
  private errorPatterns: Map<string, number> = new Map();
  private sessionId: string;
  private maxErrors: number = 1000;
  private performanceMonitor: any = null;

  private constructor() {
    this.sessionId = this.generateSessionId();
    this.loadConfigFromEnv();
    this.setupGlobalErrorHandlers();
  }

  public static getInstance(): ErrorTracker {
    if (!ErrorTracker.instance) {
      ErrorTracker.instance = new ErrorTracker();
    }
    return ErrorTracker.instance;
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private loadConfigFromEnv(): void {
    // 최대 에러 수 설정
    const maxErrors = process.env['ERROR_TRACKING_MAX_ERRORS'];
    if (maxErrors) {
      const max = parseInt(maxErrors);
      if (max > 0) {
        this.maxErrors = max;
      }
    }
  }

  public setPerformanceMonitor(monitor: any): void {
    this.performanceMonitor = monitor;
  }

  private setupGlobalErrorHandlers(): void {
    // Node.js 환경
    if (typeof process !== 'undefined') {
      process.on('uncaughtException', (error: Error) => {
        this.trackError('system', 'uncaughtException', error, []);
      });

      process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
        const error =
          reason instanceof Error ? reason : new Error(String(reason));
        this.trackError('system', 'unhandledRejection', error, [
          reason,
          promise,
        ]);
      });
    }

    // 브라우저 환경
    if (typeof window !== 'undefined') {
      window.addEventListener('error', (event: ErrorEvent) => {
        this.trackError(
          'browser',
          'window.error',
          event.error || new Error(event.message),
          [event.message, event.filename, event.lineno, event.colno]
        );
      });

      window.addEventListener(
        'unhandledrejection',
        (event: PromiseRejectionEvent) => {
          const error =
            event.reason instanceof Error
              ? event.reason
              : new Error(String(event.reason));
          this.trackError('browser', 'unhandledrejection', error, [
            event.reason,
          ]);
        }
      );
    }
  }

  public trackError(
    category: string,
    method: string,
    error: Error,
    parameters: any[] = [],
    component: string = 'unknown'
  ): void {
    const errorContext: ErrorContext = {
      timestamp: new Date().toISOString(),
      error,
      stack: error.stack || '',
      category,
      component,
      method,
      parameters,
      performance: this.getPerformanceData(),
      userAgent: this.getUserAgent(),
      url: this.getCurrentUrl(),
      sessionId: this.sessionId,
    };

    this.errors.push(errorContext);

    // 에러 패턴 분석
    const errorKey = `${category}:${component}:${method}`;
    this.errorPatterns.set(
      errorKey,
      (this.errorPatterns.get(errorKey) || 0) + 1
    );

    // 최대 에러 수 제한
    if (this.errors.length > this.maxErrors) {
      this.errors = this.errors.slice(-this.maxErrors);
    }

    // 콘솔에 에러 출력
    this.logError(errorContext);
  }

  private getPerformanceData(): any {
    if (!this.performanceMonitor) return {};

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
      return {};
    }
  }

  private getUserAgent(): string | undefined {
    if (typeof navigator !== 'undefined') {
      return navigator.userAgent;
    }
    return undefined;
  }

  private getCurrentUrl(): string | undefined {
    if (typeof window !== 'undefined' && window.location) {
      return window.location.href;
    }
    return undefined;
  }

  private logError(errorContext: ErrorContext): void {
    const { error, category, component, method, timestamp } = errorContext;

    console.group(
      `❌ Error in ${category}:${component}:${method} at ${timestamp}`
    );
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
    console.error('Context:', {
      category,
      component,
      method,
      parameters: errorContext.parameters,
      performance: errorContext.performance,
    });
    console.groupEnd();
  }

  public getErrors(
    category?: string,
    component?: string,
    limit?: number
  ): ErrorContext[] {
    let filtered = this.errors;

    if (category) {
      filtered = filtered.filter(error => error.category === category);
    }

    if (component) {
      filtered = filtered.filter(error => error.component === component);
    }

    if (limit) {
      filtered = filtered.slice(-limit);
    }

    return filtered;
  }

  public getErrorAnalysis(): ErrorAnalysis[] {
    const analysis: ErrorAnalysis[] = [];

    for (const [errorKey, frequency] of this.errorPatterns) {
      const [category, component, method] = errorKey.split(':');
      const errors = this.errors.filter(
        error =>
          error.category === category &&
          error.component === component &&
          error.method === method
      );

      const severity = this.calculateSeverity(frequency);
      const impact = this.assessImpact(errors);
      const suggestions = this.generateSuggestions(
        category || 'unknown',
        component || 'unknown',
        method || 'unknown',
        errors
      );
      const relatedErrors = this.findRelatedErrors(
        category || 'unknown',
        component || 'unknown'
      );

      analysis.push({
        severity,
        category: category || 'unknown',
        frequency,
        impact,
        suggestions,
        relatedErrors,
      });
    }

    return analysis.sort((a, b) => b.frequency - a.frequency);
  }

  private calculateSeverity(
    frequency: number
  ): 'low' | 'medium' | 'high' | 'critical' {
    if (frequency >= 100) return 'critical';
    if (frequency >= 50) return 'high';
    if (frequency >= 10) return 'medium';
    return 'low';
  }

  private assessImpact(errors: ErrorContext[]): string {
    const recentErrors = errors.filter(error => {
      const errorTime = new Date(error.timestamp).getTime();
      const oneHourAgo = Date.now() - 60 * 60 * 1000;
      return errorTime > oneHourAgo;
    });

    if (recentErrors.length === 0) return 'No recent errors';
    if (recentErrors.length < 5) return 'Low impact - occasional errors';
    if (recentErrors.length < 20) return 'Medium impact - frequent errors';
    return 'High impact - constant errors';
  }

  private generateSuggestions(
    category: string,
    component: string,
    method: string,
    errors: ErrorContext[]
  ): string[] {
    const suggestions: string[] = [];

    // 일반적인 제안
    suggestions.push(`Add error handling in ${component}.${method}`);
    suggestions.push(`Implement retry logic for ${category} operations`);
    suggestions.push(`Add input validation for ${method} parameters`);

    // 에러 타입별 제안
    const errorTypes = new Set(errors.map(error => error.error.name));

    if (errorTypes.has('TypeError')) {
      suggestions.push('Check parameter types and add type guards');
    }

    if (errorTypes.has('ReferenceError')) {
      suggestions.push('Verify variable declarations and scope');
    }

    if (errorTypes.has('RangeError')) {
      suggestions.push('Validate array indices and numeric bounds');
    }

    // 성능 관련 제안
    const slowErrors = errors.filter(
      error =>
        error.performance?.frameTime && error.performance.frameTime > 16.67
    );

    if (slowErrors.length > 0) {
      suggestions.push('Optimize performance-critical operations');
    }

    return suggestions;
  }

  private findRelatedErrors(category: string, component: string): string[] {
    const related = this.errors.filter(
      error => error.category === category || error.component === component
    );

    return related.map(
      error => `${error.category}:${error.component}:${error.method}`
    );
  }

  public getErrorStats(): any {
    const totalErrors = this.errors.length;
    const errorCounts = new Map<string, number>();
    const componentCounts = new Map<string, number>();
    const categoryCounts = new Map<string, number>();

    this.errors.forEach(error => {
      const errorKey = `${error.category}:${error.component}:${error.method}`;
      errorCounts.set(errorKey, (errorCounts.get(errorKey) || 0) + 1);
      componentCounts.set(
        error.component,
        (componentCounts.get(error.component) || 0) + 1
      );
      categoryCounts.set(
        error.category,
        (categoryCounts.get(error.category) || 0) + 1
      );
    });

    return {
      totalErrors,
      sessionId: this.sessionId,
      errorPatterns: Object.fromEntries(errorCounts),
      componentCounts: Object.fromEntries(componentCounts),
      categoryCounts: Object.fromEntries(categoryCounts),
      recentErrors: this.errors.slice(-10),
    };
  }

  public clearErrors(): void {
    this.errors = [];
    this.errorPatterns.clear();
  }

  public exportErrors(): string {
    return JSON.stringify(
      {
        sessionId: this.sessionId,
        errors: this.errors,
        patterns: Object.fromEntries(this.errorPatterns),
        analysis: this.getErrorAnalysis(),
      },
      null,
      2
    );
  }

  public getSessionId(): string {
    return this.sessionId;
  }

  public setMaxErrors(max: number): void {
    this.maxErrors = max;
  }
}

// 편의 함수들
export const errorTracker = ErrorTracker.getInstance();

export function trackError(
  category: string,
  method: string,
  error: Error,
  parameters: any[] = [],
  component: string = 'unknown'
): void {
  errorTracker.trackError(category, method, error, parameters, component);
}
