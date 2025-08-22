/**
 * G-Engine 알람 시스템
 * GameMaker의 Alarm 0-11 시스템을 참고하여 설계
 */

import { EventManager, EventType } from './EventManager';

// 알람 상태 정보 타입 정의
export interface AlarmStatus {
  id: number;
  delay: number;
  elapsed: number;
  remaining: number;
  isActive: boolean;
  isRepeating: boolean;
  repeatCount: number;
  progress: number;
}

/**
 * 개별 알람 클래스
 */
export class Alarm {
  public id: number;
  private delay: number;
  private callback: () => void;
  private elapsed: number = 0;
  private isActive: boolean = true;
  private isRepeating: boolean = false;
  private repeatCount: number = 0;
  private maxRepeats: number = 0;

  constructor(
    id: number,
    delay: number,
    callback: () => void,
    isRepeating: boolean = false,
    maxRepeats: number = 0
  ) {
    this.id = id;
    this.delay = delay;
    this.callback = callback;
    this.isRepeating = isRepeating;
    this.maxRepeats = maxRepeats;
  }

  /**
   * 알람 업데이트
   * @param deltaTime 델타 타임
   * @returns 알람이 완료되었는지 여부
   */
  public update(deltaTime: number): boolean {
    if (!this.isActive) return false;

    this.elapsed += deltaTime;

    if (this.elapsed >= this.delay) {
      this.execute();

      if (
        this.isRepeating &&
        (this.maxRepeats === 0 || this.repeatCount < this.maxRepeats)
      ) {
        // 반복 알람인 경우 재설정
        this.elapsed = 0;
        this.repeatCount++;
        return false;
      } else {
        // 알람 완료
        return true;
      }
    }

    return false;
  }

  /**
   * 알람 실행
   */
  public execute(): void {
    try {
      this.callback();
    } catch (error) {
      console.error(`Alarm ${this.id} execution error:`, error);
    }
  }

  /**
   * 알람 활성화/비활성화
   */
  public setActive(active: boolean): void {
    this.isActive = active;
  }

  /**
   * 알람 지연 시간 설정
   */
  public setDelay(delay: number): void {
    this.delay = delay;
    this.elapsed = 0;
  }

  /**
   * 알람 초기화
   */
  public reset(): void {
    this.elapsed = 0;
    this.repeatCount = 0;
    this.isActive = true;
  }

  /**
   * 알람 상태 정보 반환
   */
  public getStatus(): AlarmStatus {
    return {
      id: this.id,
      delay: this.delay,
      elapsed: this.elapsed,
      remaining: Math.max(0, this.delay - this.elapsed),
      isActive: this.isActive,
      isRepeating: this.isRepeating,
      repeatCount: this.repeatCount,
      progress: Math.min(1, this.elapsed / this.delay),
    };
  }

  /**
   * 알람이 활성 상태인지 확인
   */
  public isActiveAlarm(): boolean {
    return this.isActive;
  }

  /**
   * 알람이 반복 알람인지 확인
   */
  public isRepeatingAlarm(): boolean {
    return this.isRepeating;
  }
}

/**
 * 알람 시스템 클래스
 * GameMaker의 12개 알람 슬롯을 지원
 */
export class AlarmSystem {
  private static instance: AlarmSystem;
  private alarms: Map<number, Alarm> = new Map();
  private nextAlarmId: number = 0;
  private eventManager: EventManager;

  // GameMaker 스타일의 12개 알람 슬롯
  private readonly ALARM_SLOTS = 12;
  private alarmSlots: (Alarm | null)[] = new Array(this.ALARM_SLOTS).fill(null);

  private constructor() {
    this.eventManager = EventManager.getInstance();
  }

  /**
   * 싱글톤 인스턴스 반환
   */
  public static getInstance(): AlarmSystem {
    if (!AlarmSystem.instance) {
      AlarmSystem.instance = new AlarmSystem();
    }
    return AlarmSystem.instance;
  }

  /**
   * 새로운 알람 생성
   * @param delay 지연 시간 (초)
   * @param callback 알람 완료 시 실행할 콜백
   * @param isRepeating 반복 알람 여부
   * @param maxRepeats 최대 반복 횟수 (0 = 무한 반복)
   * @returns 알람 ID
   */
  public createAlarm(
    delay: number,
    callback: () => void,
    isRepeating: boolean = false,
    maxRepeats: number = 0
  ): number {
    const id = this.nextAlarmId++;
    const alarm = new Alarm(id, delay, callback, isRepeating, maxRepeats);
    this.alarms.set(id, alarm);

    // 알람 생성 이벤트 발생
    this.eventManager.emitEvent({
      type: EventType.ALARM,
      target: this,
      data: { action: 'created', alarmId: id, delay },
      timestamp: performance.now(),
    });

    return id;
  }

  /**
   * GameMaker 스타일 알람 슬롯 설정
   * @param slot 알람 슬롯 번호 (0-11)
   * @param delay 지연 시간 (초)
   * @param callback 알람 완료 시 실행할 콜백
   */
  public setAlarm(slot: number, delay: number, callback: () => void): void {
    if (slot < 0 || slot >= this.ALARM_SLOTS) {
      console.warn(
        `Invalid alarm slot: ${slot}. Must be 0-${this.ALARM_SLOTS - 1}`
      );
      return;
    }

    // 기존 알람 제거
    if (this.alarmSlots[slot]) {
      this.alarmSlots[slot] = null;
    }

    if (delay > 0) {
      const alarm = new Alarm(slot, delay, callback);
      this.alarmSlots[slot] = alarm;
      this.alarms.set(slot, alarm);
    }
  }

  /**
   * 알람 제거
   * @param id 알람 ID
   * @returns 제거 성공 여부
   */
  public removeAlarm(id: number): boolean {
    const alarm = this.alarms.get(id);
    if (alarm) {
      this.alarms.delete(id);

      // 슬롯에서도 제거
      if (id < this.ALARM_SLOTS && this.alarmSlots[id] === alarm) {
        this.alarmSlots[id] = null;
      }

      return true;
    }
    return false;
  }

  /**
   * 알람 슬롯 비우기
   * @param slot 알람 슬롯 번호
   */
  public clearAlarmSlot(slot: number): void {
    if (slot >= 0 && slot < this.ALARM_SLOTS) {
      const alarm = this.alarmSlots[slot];
      if (alarm) {
        this.alarms.delete(alarm.id);
        this.alarmSlots[slot] = null;
      }
    }
  }

  /**
   * 모든 알람 제거
   */
  public clearAllAlarms(): void {
    this.alarms.clear();
    this.alarmSlots.fill(null);
  }

  /**
   * 알람 업데이트 (매 프레임 호출)
   * @param deltaTime 델타 타임
   */
  public update(deltaTime: number): void {
    const completedAlarms: number[] = [];

    // 모든 알람 업데이트
    for (const [id, alarm] of this.alarms) {
      if (alarm.update(deltaTime)) {
        completedAlarms.push(id);
      }
    }

    // 완료된 알람 제거
    for (const id of completedAlarms) {
      this.alarms.delete(id);

      // 슬롯에서도 제거
      if (id < this.ALARM_SLOTS && this.alarmSlots[id]) {
        this.alarmSlots[id] = null;
      }
    }
  }

  /**
   * 알람 상태 확인
   * @param id 알람 ID
   * @returns 알람이 활성 상태인지 여부
   */
  public isAlarmActive(id: number): boolean {
    return this.alarms.has(id);
  }

  /**
   * 알람 슬롯 상태 확인
   * @param slot 알람 슬롯 번호
   * @returns 슬롯에 활성 알람이 있는지 여부
   */
  public isAlarmSlotActive(slot: number): boolean {
    return (
      slot >= 0 && slot < this.ALARM_SLOTS && this.alarmSlots[slot] !== null
    );
  }

  /**
   * 알람 시간 설정
   * @param id 알람 ID
   * @param delay 새로운 지연 시간
   */
  public setAlarmDelay(id: number, delay: number): void {
    const alarm = this.alarms.get(id);
    if (alarm) {
      alarm.setDelay(delay);
    }
  }

  /**
   * 알람 슬롯 시간 설정
   * @param slot 알람 슬롯 번호
   * @param delay 새로운 지연 시간
   */
  public setAlarmSlotDelay(slot: number, delay: number): void {
    if (slot >= 0 && slot < this.ALARM_SLOTS && this.alarmSlots[slot]) {
      this.alarmSlots[slot]!.setDelay(delay);
    }
  }

  /**
   * 알람 재설정
   * @param id 알람 ID
   */
  public resetAlarm(id: number): void {
    const alarm = this.alarms.get(id);
    if (alarm) {
      alarm.reset();
    }
  }

  /**
   * 알람 슬롯 재설정
   * @param slot 알람 슬롯 번호
   */
  public resetAlarmSlot(slot: number): void {
    if (slot >= 0 && slot < this.ALARM_SLOTS && this.alarmSlots[slot]) {
      this.alarmSlots[slot]!.reset();
    }
  }

  /**
   * 알람 통계 정보 반환
   */
  public getStats(): {
    totalAlarms: number;
    activeAlarms: number;
    activeSlots: number;
    nextId: number;
  } {
    let activeSlots = 0;
    for (let i = 0; i < this.ALARM_SLOTS; i++) {
      if (this.alarmSlots[i] !== null) {
        activeSlots++;
      }
    }

    return {
      totalAlarms: this.alarms.size,
      activeAlarms: this.alarms.size,
      activeSlots,
      nextId: this.nextAlarmId,
    };
  }

  /**
   * 특정 알람 정보 반환
   * @param id 알람 ID
   */
  public getAlarmInfo(id: number): AlarmStatus | null {
    const alarm = this.alarms.get(id);
    return alarm ? alarm.getStatus() : null;
  }

  /**
   * 알람 슬롯 정보 반환
   * @param slot 알람 슬롯 번호
   */
  public getAlarmSlotInfo(slot: number): AlarmStatus | null {
    if (slot >= 0 && slot < this.ALARM_SLOTS && this.alarmSlots[slot]) {
      return this.alarmSlots[slot]!.getStatus();
    }
    return null;
  }

  /**
   * 모든 알람 슬롯 정보 반환
   */
  public getAllAlarmSlotInfo(): (AlarmStatus | null)[] {
    return this.alarmSlots.map(slot => (slot ? slot.getStatus() : null));
  }
}
