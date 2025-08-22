/**
 * 오디오 관리 시스템
 * 게임 사운드와 음악을 효율적으로 관리
 * GameMaker의 audio system을 참고하여 설계
 */
export class AudioManager {
  private audioContext: AudioContext | null = null;
  private sounds: Map<string, AudioBuffer> = new Map();
  private music: Map<string, AudioBuffer> = new Map();
  private activeSources: Map<string, AudioBufferSourceNode> = new Map();

  // 오디오 설정
  private masterVolume: number = 1.0;
  private soundVolume: number = 1.0;
  private musicVolume: number = 1.0;
  private isMuted: boolean = false;

  // 성능 최적화
  private maxConcurrentSounds: number = 16;

  constructor() {
    this.initializeAudioContext();
  }

  /**
   * Web Audio API 초기화
   */
  private initializeAudioContext(): void {
    if (typeof window !== 'undefined' && window.AudioContext) {
      try {
        this.audioContext = new AudioContext();
        console.log('🎵 Audio context initialized');
      } catch (error) {
        console.warn('Audio context initialization failed:', error);
      }
    }
  }

  /**
   * 오디오 컨텍스트 상태 확인
   */
  private ensureAudioContext(): boolean {
    if (!this.audioContext) {
      console.warn('Audio context not available');
      return false;
    }

    // 일시정지된 상태라면 재개
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }

    return true;
  }

  /**
   * 사운드 로드
   */
  public async loadSound(name: string, url: string): Promise<boolean> {
    if (!this.ensureAudioContext()) return false;

    try {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.audioContext!.decodeAudioData(arrayBuffer);

      this.sounds.set(name, audioBuffer);
      console.log(`🔊 Sound '${name}' loaded successfully`);
      return true;
    } catch (error) {
      console.error(`Failed to load sound '${name}':`, error);
      return false;
    }
  }

  /**
   * 음악 로드
   */
  public async loadMusic(name: string, url: string): Promise<boolean> {
    if (!this.ensureAudioContext()) return false;

    try {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.audioContext!.decodeAudioData(arrayBuffer);

      this.music.set(name, audioBuffer);
      console.log(`🎵 Music '${name}' loaded successfully`);
      return true;
    } catch (error) {
      console.error(`Failed to load music '${name}':`, error);
      return false;
    }
  }

  /**
   * 사운드 재생
   */
  public playSound(name: string, options: SoundOptions = {}): string | null {
    if (!this.ensureAudioContext()) return null;

    const audioBuffer = this.sounds.get(name);
    if (!audioBuffer) {
      console.warn(`Sound '${name}' not found`);
      return null;
    }

    // 동시 재생 제한 체크
    if (this.activeSources.size >= this.maxConcurrentSounds) {
      console.warn('Maximum concurrent sounds reached');
      return null;
    }

    try {
      const source = this.audioContext!.createBufferSource();
      const gainNode = this.audioContext!.createGain();

      source.buffer = audioBuffer;
      source.loop = options.loop || false;

      // 볼륨 설정
      const volume =
        this.masterVolume * this.soundVolume * (options.volume || 1.0);
      gainNode.gain.value = this.isMuted ? 0 : volume;

      // 연결
      source.connect(gainNode);
      gainNode.connect(this.audioContext!.destination);

      // 재생
      source.start(0, options.offset || 0, options.duration);

      // 활성 소스 관리
      const sourceId = `sound_${Date.now()}_${Math.random()}`;
      this.activeSources.set(sourceId, source);

      // 재생 완료 시 정리
      source.onended = () => {
        this.activeSources.delete(sourceId);
      };

      return sourceId;
    } catch (error) {
      console.error(`Failed to play sound '${name}':`, error);
      return null;
    }
  }

  /**
   * 음악 재생
   */
  public playMusic(name: string, options: MusicOptions = {}): string | null {
    if (!this.ensureAudioContext()) return null;

    const audioBuffer = this.music.get(name);
    if (!audioBuffer) {
      console.warn(`Music '${name}' not found`);
      return null;
    }

    try {
      const source = this.audioContext!.createBufferSource();
      const gainNode = this.audioContext!.createGain();

      source.buffer = audioBuffer;
      source.loop = options.loop !== false; // 음악은 기본적으로 루프

      // 볼륨 설정
      const volume =
        this.masterVolume * this.musicVolume * (options.volume || 1.0);
      gainNode.gain.value = this.isMuted ? 0 : volume;

      // 페이드 인 효과
      if (options.fadeIn) {
        gainNode.gain.setValueAtTime(0, this.audioContext!.currentTime);
        gainNode.gain.linearRampToValueAtTime(
          volume,
          this.audioContext!.currentTime + options.fadeIn
        );
      }

      // 연결
      source.connect(gainNode);
      gainNode.connect(this.audioContext!.destination);

      // 재생
      source.start(0, options.offset || 0, options.duration);

      // 활성 소스 관리
      const sourceId = `music_${Date.now()}_${Math.random()}`;
      this.activeSources.set(sourceId, source);

      // 재생 완료 시 정리
      source.onended = () => {
        this.activeSources.delete(sourceId);
      };

      return sourceId;
    } catch (error) {
      console.error(`Failed to play music '${name}':`, error);
      return null;
    }
  }

  /**
   * 오디오 정지
   */
  public stopAudio(sourceId: string): boolean {
    const source = this.activeSources.get(sourceId);
    if (source) {
      try {
        source.stop();
        this.activeSources.delete(sourceId);
        return true;
      } catch (error) {
        console.error('Failed to stop audio:', error);
      }
    }
    return false;
  }

  /**
   * 모든 오디오 정지
   */
  public stopAllAudio(): void {
    for (const [_sourceId, source] of this.activeSources.entries()) {
      try {
        source.stop();
      } catch (error) {
        // 이미 정지된 소스는 무시
      }
    }
    this.activeSources.clear();
  }

  /**
   * 볼륨 설정
   */
  public setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    this.updateAllVolumes();
  }

  public setSoundVolume(volume: number): void {
    this.soundVolume = Math.max(0, Math.min(1, volume));
    this.updateAllVolumes();
  }

  public setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    this.updateAllVolumes();
  }

  /**
   * 모든 볼륨 업데이트
   */
  private updateAllVolumes(): void {
    // 실제 구현에서는 모든 활성 소스의 볼륨을 업데이트
    // 여기서는 간단한 구현
  }

  /**
   * 음소거 설정
   */
  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    this.updateAllVolumes();
  }

  /**
   * 오디오 일시정지/재개
   */
  public pauseAudio(): void {
    if (this.audioContext && this.audioContext.state === 'running') {
      this.audioContext.suspend();
    }
  }

  public resumeAudio(): void {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  /**
   * 매 프레임 업데이트
   */
  public update(_deltaTime: number): void {
    // 오디오 상태 확인 및 관리
    if (this.audioContext && this.audioContext.state === 'suspended') {
      // 자동 재개 시도
      this.audioContext.resume();
    }
  }

  /**
   * 오디오 정보 가져오기
   */
  public getAudioInfo(): any {
    return {
      contextState: this.audioContext?.state || 'unavailable',
      loadedSounds: this.sounds.size,
      loadedMusic: this.music.size,
      activeSources: this.activeSources.size,
      maxConcurrentSounds: this.maxConcurrentSounds,
      volumes: {
        master: this.masterVolume,
        sound: this.soundVolume,
        music: this.musicVolume,
      },
      muted: this.isMuted,
    };
  }

  /**
   * 리소스 정리
   */
  public dispose(): void {
    this.stopAllAudio();

    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }

    this.sounds.clear();
    this.music.clear();
    this.activeSources.clear();
  }
}

// 오디오 옵션 인터페이스들
interface SoundOptions {
  loop?: boolean;
  volume?: number;
  offset?: number;
  duration?: number;
}

interface MusicOptions {
  loop?: boolean;
  volume?: number;
  offset?: number;
  duration?: number;
  fadeIn?: number;
}
