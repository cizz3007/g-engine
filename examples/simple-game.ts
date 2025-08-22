import { Engine, GameObject, Component, Vector2 } from '../src/index';

/**
 * 간단한 플레이어 컨트롤러 컴포넌트
 * GameMaker의 behavior와 유사한 기능
 */
class PlayerController extends Component {
  private speed: number = 200; // 픽셀/초
  private keys: Set<string> = new Set();

  constructor() {
    super();
    this.setPriority(1); // 높은 우선순위로 업데이트
  }

  protected onUpdate(deltaTime: number): void {
    if (!this.gameObject) return;

    const transform = this.gameObject.transform;
    const deltaSeconds = deltaTime / 1000;

    // 입력 처리
    this.handleInput();

    // 이동 계산
    let moveX = 0;
    let moveY = 0;

    if (this.keys.has('w') || this.keys.has('ArrowUp')) {
      moveY -= this.speed * deltaSeconds;
    }
    if (this.keys.has('s') || this.keys.has('ArrowDown')) {
      moveY += this.speed * deltaSeconds;
    }
    if (this.keys.has('a') || this.keys.has('ArrowLeft')) {
      moveX -= this.speed * deltaSeconds;
    }
    if (this.keys.has('d') || this.keys.has('ArrowRight')) {
      moveX += this.speed * deltaSeconds;
    }

    // 이동 적용
    if (moveX !== 0 || moveY !== 0) {
      transform.translate(moveX, moveY);
    }

    // 화면 경계 체크
    this.clampToScreen();
  }

  private handleInput(): void {
    // 키보드 이벤트 리스너 (실제 구현에서는 InputManager 사용)
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', e => {
        this.keys.add(e.key.toLowerCase());
      });

      window.addEventListener('keyup', e => {
        this.keys.delete(e.key.toLowerCase());
      });
    }
  }

  private clampToScreen(): void {
    if (!this.gameObject) return;

    const transform = this.gameObject.transform;
    const position = transform.position;

    // 화면 경계 (800x600 가정)
    const screenWidth = 800;
    const screenHeight = 600;

    if (position.x < 0) position.x = 0;
    if (position.x > screenWidth) position.x = screenWidth;
    if (position.y < 0) position.y = 0;
    if (position.y > screenHeight) position.y = screenHeight;
  }

  public onAttach(): void {
    console.log('🎮 PlayerController가 플레이어에 연결되었습니다!');
  }
}

/**
 * 간단한 애니메이션 컴포넌트
 * GameMaker의 sprite animation과 유사
 */
class SimpleAnimation extends Component {
  private frameCount: number = 0;
  private animationSpeed: number = 10; // 프레임당 업데이트

  protected onUpdate(deltaTime: number): void {
    if (!this.gameObject) return;

    this.frameCount++;

    // 애니메이션 업데이트
    if (this.frameCount % this.animationSpeed === 0) {
      const transform = this.gameObject.transform;

      // 간단한 회전 애니메이션
      transform.rotate(0.1);

      // 크기 펄스 애니메이션
      const scale = Math.sin(this.frameCount * 0.1) * 0.1 + 1;
      transform.setScale(scale, scale);
    }
  }

  public onAttach(): void {
    console.log('🎬 SimpleAnimation이 오브젝트에 연결되었습니다!');
  }
}

/**
 * 간단한 게임 예제
 */
export function createSimpleGame() {
  console.log('🎮 G-Engine 간단한 게임 예제를 시작합니다!');

  // 엔진 인스턴스 가져오기
  const engine = Engine.getInstance();

  // 플레이어 오브젝트 생성
  const player = new GameObject('Player');
  player.transform.setPosition(400, 300); // 화면 중앙

  // 플레이어에 컴포넌트 추가
  player.addComponent(new PlayerController());
  player.addComponent(new SimpleAnimation());

  // 플레이어를 씬에 추가
  engine.getSceneManager().addGameObject(player);

  // 몇 개의 장식 오브젝트 생성
  for (let i = 0; i < 5; i++) {
    const decoration = new GameObject(`Decoration_${i}`);
    decoration.transform.setPosition(Math.random() * 800, Math.random() * 600);
    decoration.addComponent(new SimpleAnimation());
    engine.getSceneManager().addGameObject(decoration);
  }

  // 엔진 시작
  engine.start();

  // 성능 모니터링
  const performanceInterval = setInterval(() => {
    const stats = engine.getPerformanceStats();
    console.log('📊 성능 통계:', {
      FPS: stats.fps.current,
      '메모리 사용량 (MB)': stats.memory
        ? Math.round(stats.memory.heapUsed / 1024 / 1024)
        : 'N/A',
      'CPU 사용률 (%)': stats.cpu.percentage,
    });

    // 최적화 제안 확인
    const suggestions = engine
      .getPerformanceMonitor()
      .getOptimizationSuggestions();
    if (suggestions.length > 0) {
      console.log('💡 최적화 제안:');
      suggestions.forEach(suggestion => console.log(`  - ${suggestion}`));
    }
  }, 2000);

  // 30초 후 게임 종료
  setTimeout(() => {
    clearInterval(performanceInterval);
    engine.stop();
    console.log('🎯 게임 예제가 완료되었습니다!');
  }, 30000);

  return {
    engine,
    player,
    stop: () => {
      clearInterval(performanceInterval);
      engine.stop();
    },
  };
}

// 개발 모드에서 자동 실행
if (process.env.NODE_ENV === 'development') {
  console.log('🚀 G-Engine 간단한 게임 예제를 개발 모드로 시작합니다...');
  createSimpleGame();
}
