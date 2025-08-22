# 🎮 G-Engine

**고성능 게임 엔진** - Node.js, TypeScript, WebAssembly로 구축된 최적화 중심의 게임 개발 플랫폼

## ✨ 특징

- 🚀 **GameMaker 스타일 아키텍처**: 친숙한 게임 개발 패러다임
- ⚡ **성능 최적화**: CPU와 메모리 사용률을 지속적으로 모니터링하고 최적화
- 🧩 **컴포넌트 기반 시스템**: 모듈화되고 재사용 가능한 게임 로직
- 📊 **실시간 성능 모니터링**: FPS, 메모리, CPU 사용률 추적
- 🔄 **객체 풀링**: 메모리 할당 최소화로 가비지 컬렉션 부하 감소
- 🎯 **TypeScript 지원**: 타입 안전성과 개발자 경험 향상
- 🌐 **WebAssembly 준비**: 향후 성능 향상을 위한 WASM 통합 준비

## 🏗️ 현재 구현 상태

### ✅ 완성된 시스템

- **Engine**: 게임 엔진의 메인 컨트롤러
- **GameLoop**: 고성능 게임 루프 (고정/가변 시간 스텝 지원)
- **GameObject**: 게임 오브젝트의 기본 클래스
- **Component**: 재사용 가능한 기능 모듈
- **Transform**: 위치, 회전, 크기 관리
- **PerformanceMonitor**: 실시간 성능 추적 및 최적화 제안
- **SceneManager**: 씬과 게임 오브젝트 관리
- **InputManager**: 키보드, 마우스, 터치 입력 관리
- **AudioManager**: 오디오 재생 및 관리
- **Renderer**: 2D 렌더링 시스템
- **ResourceManager**: 리소스 로딩 및 관리
- **Vector2**: 고성능 2D 벡터 수학

### 🔄 개발 중인 시스템

- **WebAssembly 통합**: 성능 향상을 위한 WASM 모듈
- **물리 엔진**: 충돌 감지 및 물리 시뮬레이션
- **파티클 시스템**: 시각적 효과 시스템
- **UI 시스템**: 사용자 인터페이스 관리

## 🚀 시작하기

### 빌드 도구

G-Engine은 **Turbo**를 사용하여 고성능 빌드 파이프라인을 제공합니다.

```bash
# Turbo를 사용한 빌드
yarn turbo:build          # 전체 빌드
yarn turbo:build:lib      # 라이브러리 빌드
yarn turbo:build:web      # 웹 빌드

# 코드 품질 검사
yarn turbo:lint           # ESLint 실행
yarn turbo:format         # Prettier 포맷팅
yarn turbo:format:check   # Prettier 체크
yarn turbo:type-check     # TypeScript 타입 검사

# 테스트
yarn turbo:test           # 테스트 실행
```

### 설치

```bash
# 저장소 클론
git clone <repository-url>
cd g-engine

# 의존성 설치
yarn install

# 간단한 테스트 실행
yarn test

# 개발 모드 실행
yarn dev
```

### 기본 사용법

```typescript
import { SimpleEngine, SimpleGameObject } from './src/simple';

// 엔진 생성 및 시작
const engine = new SimpleEngine();
engine.start();

// 게임 오브젝트 생성
const player = new SimpleGameObject('Player', 100, 100);
const enemy = new SimpleGameObject('Enemy', 200, 150);

// 오브젝트 이동
player.move(10, 5);
enemy.move(-5, 10);

// 상태 확인
console.log(`플레이어 위치: (${player.getPosition().x}, ${player.getPosition().y})`);

// 엔진 정지
engine.stop();
```

## 📚 API 문서

### SimpleEngine

현재 구현된 간단한 게임 엔진입니다.

```typescript
class SimpleEngine {
  start(): void; // 엔진 시작
  stop(): void; // 엔진 정지
  getStatus(): string; // 현재 상태 반환
}
```

### SimpleGameObject

기본 게임 오브젝트 클래스입니다.

```typescript
class SimpleGameObject {
  constructor(name: string, x?: number, y?: number);
  move(dx: number, dy: number): void; // 이동
  getPosition(): { x: number; y: number }; // 위치 반환
}
```

## 🎯 GameMaker 호환성

G-Engine은 GameMaker의 핵심 개념들을 TypeScript로 구현했습니다:

| GameMaker  | G-Engine   | 설명                      |
| ---------- | ---------- | ------------------------- |
| Instance   | GameObject | 게임 오브젝트의 기본 단위 |
| Behavior   | Component  | 재사용 가능한 기능 모듈   |
| Step Event | update()   | 매 프레임 실행되는 로직   |
| Draw Event | render()   | 렌더링 로직               |
| Variables  | Properties | 오브젝트 속성             |
| Functions  | Methods    | 오브젝트 메서드           |

## 🔧 개발 가이드

### 새로운 컴포넌트 생성

```typescript
import { Component } from './core/Component';

export class PlayerController extends Component {
  protected onUpdate(deltaTime: number): void {
    // 플레이어 입력 처리
    if (this.gameObject) {
      const transform = this.gameObject.transform;
      // 이동 로직 구현
    }
  }
}
```

### 성능 최적화 팁

1. **객체 풀링 사용**: 자주 생성/파괴되는 오브젝트에 적용
2. **업데이트 간격 조정**: 필요에 따라 업데이트 빈도 조절
3. **더티 플래그 활용**: 변경된 오브젝트만 업데이트
4. **공간 분할**: 대량의 오브젝트를 효율적으로 관리

## 📊 성능 벤치마크

```bash
npm run benchmark
```

벤치마크 결과는 다음을 측정합니다:

- FPS (프레임률)
- 메모리 사용량
- CPU 사용률
- 렌더링 성능
- 업데이트 성능

## 🐛 문제 해결

### 일반적인 문제들

1. **FPS가 낮음**: `setUpdateInterval()` 사용하여 업데이트 빈도 조절
2. **메모리 사용량 높음**: 객체 풀링 및 가비지 컬렉션 최적화
3. **렌더링 지연**: 더티 플래그 시스템 활용

### 디버깅

```typescript
// 성능 통계 확인
const stats = engine.getPerformanceStats();
console.log(stats);

// 최적화 제안 받기
const suggestions = engine.getPerformanceMonitor().getOptimizationSuggestions();
console.log(suggestions);
```

## 📋 사용 가능한 스크립트

```bash
# 기본 빌드
yarn build                # TypeScript 컴파일 + 타입 선언 파일 생성
yarn build:lib            # Vite를 사용한 라이브러리 빌드 (ES, UMD, CJS)
yarn build:web            # Vite를 사용한 웹 빌드

# 개발 서버
yarn dev                  # Node.js 개발 서버
yarn dev:web              # Vite 웹 개발 서버
yarn preview:web          # 웹 빌드 미리보기

# 테스트 및 벤치마크
yarn test                 # 기본 테스트
yarn test:full            # 전체 시스템 테스트
yarn benchmark            # 성능 벤치마크

# 코드 품질
yarn lint                 # ESLint 실행
yarn lint:fix             # ESLint 자동 수정
yarn format               # Prettier 포맷팅
yarn format:check         # Prettier 체크
yarn type-check           # TypeScript 타입 검사

# 유틸리티
yarn clean                # 빌드 파일 정리
```

## 🚧 개발 로드맵

### Phase 1: 기본 시스템 ✅

- [x] 엔진 코어
- [x] 게임 루프
- [x] 오브젝트 시스템
- [x] 컴포넌트 시스템
- [x] Transform 시스템

### Phase 2: 렌더링 및 입력 🔄

- [x] 2D 렌더러
- [x] 입력 관리
- [x] 씬 관리
- [x] 리소스 관리

### Phase 3: 고급 기능 📋

- [ ] 물리 엔진
- [ ] 파티클 시스템
- [ ] UI 시스템
- [ ] 네트워킹

### Phase 4: 최적화 및 WASM 📋

- [ ] WebAssembly 통합
- [ ] 고급 성능 최적화
- [ ] 멀티스레딩 지원

## 🤝 기여하기

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 라이선스

이 프로젝트는 MIT 라이선스 하에 배포됩니다. 자세한 내용은 [LICENSE](LICENSE) 파일을 참조하세요.

## 🙏 감사의 말

- GameMaker Studio의 영감을 주신 YoYo Games
- TypeScript 팀의 훌륭한 언어 지원
- WebAssembly 커뮤니티의 혁신적인 기술

---

**G-Engine**으로 멋진 게임을 만들어보세요! 🎮✨

> 💡 **참고**: 현재는 기본 구조만 구현되어 있습니다. 완전한 기능을 원한다면 `npm run test:full`을 실행하여 전체 시스템을 테스트해보세요!
