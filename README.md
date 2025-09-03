# G-Engine

고성능 게임 엔진을 위한 통합 개발 환경(IDE)입니다. Node.js, TypeScript, WebAssembly를 기반으로 구축되었으며, 일렉트론을 통해 크로스 플랫폼 데스크톱 애플리케이션으로 제공됩니다.

## ✨ 주요 기능

### 🎮 게임 엔진

- **고성능 렌더링**: WebGL 기반 렌더링 시스템
- **물리 엔진**: 충돌 감지 및 물리 시뮬레이션
- **오디오 시스템**: 3D 공간 오디오 지원
- **입력 관리**: 키보드, 마우스, 게임패드 지원
- **이벤트 시스템**: 효율적인 이벤트 처리
- **계층 시스템**: 게임 객체 계층 구조 관리
- **카메라 시스템**: 게임 오브젝트 추적, 줌, 회전, 흔들림 효과
- **스프라이트 시스템**: 이미지 렌더링, 애니메이션, 충돌 영역 관리

### 🖥️ 통합 개발 환경 (IDE)

- **코드 에디터**: TypeScript/JavaScript 코드 편집
- **프로젝트 관리**: 프로젝트 생성, 열기, 저장
- **실시간 미리보기**: 게임 실행 및 디버깅
- **콘솔 시스템**: 로그 및 오류 출력
- **스프라이트 편집기**: 스프라이트 속성 편집, 충돌 영역 설정, 애니메이션 제어
- **크로스 플랫폼**: Windows, macOS, Linux 지원

## 🚀 빠른 시작

### 필수 요구사항

- Node.js 18+ (ESM 지원)
- Yarn 패키지 매니저
- TypeScript 컴파일러

### 설치

```bash
# 저장소 클론
git clone https://github.com/your-username/g-engine.git
cd g-engine

# 의존성 설치
yarn install

# 프로젝트 빌드
yarn build
```

### 개발 모드 실행

```bash
# 웹 버전 실행
yarn dev:web

# 일렉트론 IDE 실행
yarn dev:electron

# 또는 배치 파일 사용 (Windows)
run-ide.bat

# 또는 셸 스크립트 사용 (Linux/macOS)
./run-ide.sh
```

## 🛠️ 사용법

### 🎥 카메라 시스템

G-Engine은 강력한 카메라 시스템을 제공하여 게임의 시각적 경험을 향상시킵니다.

#### 주요 기능

- **오브젝트 추적**: 게임 오브젝트를 자동으로 따라가는 카메라
- **부드러운 추적**: 자연스러운 카메라 움직임과 부드러운 추적
- **줌 기능**: 확대/축소를 통한 다양한 시점 제공
- **회전**: 카메라 회전을 통한 역동적인 시각 효과
- **흔들림 효과**: 충돌이나 폭발 등의 상황에서 카메라 흔들림
- **경계 제한**: 카메라가 특정 영역을 벗어나지 않도록 제한
- **다중 카메라**: 여러 카메라 간의 부드러운 전환

#### 사용 예제

```typescript
import { Camera, CameraManager, GameObject, Vector2 } from 'g-engine';

// 카메라 생성
const camera = new Camera();
camera.viewportWidth = 800;
camera.viewportHeight = 600;

// 플레이어 오브젝트 추적
const player = new GameObject('Player');
camera.setTarget(player, new Vector2(0, -50)); // 플레이어 위쪽에 위치

// 카메라 효과
camera.zoomIn(1.5); // 줌 인
camera.rotate(Math.PI / 4); // 45도 회전
camera.startShake(10, 1.0); // 흔들림 효과

// 카메라 매니저를 통한 다중 카메라 관리
const cameraManager = new CameraManager(eventManager);
cameraManager.addCamera('main', camera);
cameraManager.transitionToCamera('main', 1.0); // 부드러운 전환
```

#### 카메라 설정

- **뷰포트 크기**: 화면 해상도 설정
- **줌 범위**: 최소/최대 줌 레벨 제한
- **추적 속도**: 타겟을 따라가는 속도 조절
- **부드러운 추적**: 즉시 추적 또는 부드러운 추적 선택
- **경계 설정**: 카메라가 이동할 수 있는 영역 제한

### 🐛 디버깅 시스템

G-Engine은 강력한 디버깅 시스템을 제공하여 개발 과정에서 발생하는 문제를 쉽게 파악하고 해결할 수 있습니다.

#### 디버깅 모드 실행

```bash
# 디버깅 모드 (환경 변수는 .env 파일에서 설정)
yarn debug

# 디버깅 시스템 테스트
yarn debug:test

# Node.js 디버거 연결 (ESM 환경)
yarn test:debug
```

**참고**: G-Engine은 ESM(ES Modules) 환경에서 실행됩니다. `tsx`를 사용하여 TypeScript 파일을 직접 실행합니다.

#### 디버깅 기능

- **고급 로깅 시스템**: 구조화된 로깅과 카테고리별 분류
- **에러 추적**: 상세한 에러 정보와 스택 트레이스
- **성능 모니터링**: 실시간 CPU, 메모리, 프레임 시간 추적
- **디버그 리포트**: 자동 생성되는 상세한 디버그 정보
- **개발자 도구**: 브라우저와 Node.js 환경 모두 지원

#### 환경 변수 설정 (dotenv)

G-Engine은 `dotenv`를 사용하여 환경 변수를 관리합니다. 프로젝트 루트에 `.env` 파일을 생성하여 설정하세요:

```bash
# .env 파일 예제

# Node.js 환경
NODE_ENV=development

# 로그 설정
LOG_LEVEL=3                    # 0: ERROR, 1: WARN, 2: INFO, 3: DEBUG, 4: TRACE
LOG_ENABLE_CONSOLE=true
LOG_ENABLE_FILE=false
LOG_ENABLE_PERFORMANCE=true
LOG_MAX_ENTRIES=1000

# 디버그 설정
DEBUG_ENABLED=true
DEBUG_LEVEL=detailed           # basic, detailed, verbose, expert
DEBUG_LOGGING=true
DEBUG_ERROR_TRACKING=true
DEBUG_PERFORMANCE_MONITORING=true
DEBUG_STACK_TRACES=true
DEBUG_SOURCE_MAPS=true
DEBUG_HOT_RELOAD=false
DEBUG_INSPECTOR=true

# 에러 추적 설정
ERROR_TRACKING_ENABLED=true
ERROR_TRACKING_MAX_ERRORS=1000
ERROR_TRACKING_PERFORMANCE=true
ERROR_TRACKING_SUGGESTIONS=true
ERROR_TRACKING_EXPORT_ON_EXIT=true

# 성능 모니터링 설정
PERF_TRACK_MEMORY=true
PERF_TRACK_CPU=true
PERF_TRACK_FRAME_TIME=true
PERF_TRACK_NETWORK=false
PERF_MEMORY_THRESHOLD=0.8      # 80%
PERF_CPU_THRESHOLD=0.9         # 90%
PERF_FRAME_TIME_THRESHOLD=16.67 # 60fps

# 콘솔 표시 설정
CONSOLE_SHOW_TIMESTAMPS=true
CONSOLE_SHOW_CATEGORIES=true
CONSOLE_SHOW_PERFORMANCE=true
CONSOLE_GROUP_LOGS=true
```

#### 디버깅 설정 파일

`debug.config.json` 파일을 통해 디버깅 옵션을 추가로 조정할 수 있습니다. 환경 변수가 우선적으로 적용됩니다.

### 일렉트론 IDE 사용법

#### 1. 새 프로젝트 생성

- `Ctrl+N` 또는 "파일 > 새 프로젝트" 메뉴 사용
- 프로젝트 이름과 저장 경로 지정
- 기본 게임 템플릿 선택

#### 2. 프로젝트 열기

- `Ctrl+O` 또는 "파일 > 프로젝트 열기" 메뉴 사용
- 기존 프로젝트 폴더 선택

#### 3. 코드 편집

- 중앙 코드 에디터에서 TypeScript/JavaScript 코드 작성
- G-Engine API 사용하여 게임 로직 구현
- 실시간 문법 검사 및 자동 완성

#### 4. 게임 실행

- `F5` 키 또는 "게임 > 게임 실행" 메뉴 사용
- 게임 뷰에서 실시간 게임 실행 확인
- `Shift+F5`로 게임 중지

#### 5. 프로젝트 저장

- `Ctrl+S` 또는 "파일 > 프로젝트 저장" 메뉴 사용
- 자동 저장 기능 지원

### 키보드 단축키

| 기능          | Windows/Linux | macOS      |
| ------------- | ------------- | ---------- |
| 새 프로젝트   | `Ctrl+N`      | `Cmd+N`    |
| 프로젝트 열기 | `Ctrl+O`      | `Cmd+O`    |
| 프로젝트 저장 | `Ctrl+S`      | `Cmd+S`    |
| 게임 실행     | `F5`          | `F5`       |
| 게임 중지     | `Shift+F5`    | `Shift+F5` |
| 설정          | `Ctrl+,`      | `Cmd+,`    |
| 앱 종료       | `Ctrl+Q`      | `Cmd+Q`    |

## 🎨 스프라이트 시스템

G-Engine은 강력한 스프라이트 시스템을 제공하여 게임의 시각적 요소를 효율적으로 관리할 수 있습니다.

### 주요 기능

- **이미지 관리**: 다양한 이미지 형식 지원 및 자동 로딩
- **애니메이션**: 프레임 기반 애니메이션 및 스프라이트 시트 지원
- **충돌 영역**: AABB, 원형, 다각형 충돌 형태 지원
- **변환**: 위치, 회전, 스케일, 뒤집기 등 다양한 변환 지원
- **메모리 최적화**: 스프라이트 풀링 및 자동 메모리 관리
- **성능 모니터링**: 실시간 성능 통계 및 최적화 제안

### 사용 예제

```typescript
import { Sprite, SpriteManager, GameObject, AABB, Vector2 } from 'g-engine';

// 스프라이트 매니저를 통한 리소스 관리
const spriteManager = SpriteManager.getInstance();
const sprite = await spriteManager.loadSprite('player', '/assets/player.png');

// 게임 오브젝트에 스프라이트 추가
const player = new GameObject('Player');
const spriteComponent = new Sprite();
player.addComponent(spriteComponent);

// 이미지 로드
await spriteComponent.loadImage('/assets/player.png');

// 충돌 영역 설정
const collisionShape = new AABB(new Vector2(0, 0), 32, 32);
spriteComponent.setCollisionShape(collisionShape);

// 애니메이션 추가
const walkAnimation = {
  name: 'walk',
  frames: [
    { x: 0, y: 0, width: 32, height: 32, duration: 100 },
    { x: 32, y: 0, width: 32, height: 32, duration: 100 },
    { x: 64, y: 0, width: 32, height: 32, duration: 100 },
  ],
  loop: true,
  speed: 1.0,
};
spriteComponent.addAnimation('walk', walkAnimation);

// 애니메이션 재생
spriteComponent.playAnimation('walk');
```

### 스프라이트 편집기

IDE 내장 스프라이트 편집기를 통해 다음 작업을 수행할 수 있습니다:

- **속성 편집**: 투명도, 회전, 스케일, 뒤집기 등
- **충돌 영역 설정**: 다양한 충돌 형태 및 오프셋 설정
- **애니메이션 제어**: 재생, 일시정지, 정지 등
- **성능 모니터링**: 메모리 사용량 및 최적화 제안
- **리소스 관리**: 스프라이트 업로드, 검색, 정리

## 🏗️ 프로젝트 구조

```
g-engine/
├── src/                    # 소스 코드 (ESM 모듈)
│   ├── core/              # 핵심 엔진 컴포넌트
│   ├── input/             # 입력 처리 시스템
│   ├── math/              # 수학 유틸리티
│   ├── physics/           # 물리 엔진
│   └── simple/            # 예제 및 테스트
├── electron/              # 일렉트론 IDE (ESM 환경)
│   ├── main.mjs           # 메인 프로세스 (ESM)
│   ├── preload.mjs        # 프리로드 스크립트 (ESM)
│   ├── renderer.js        # 렌더러 프로세스
│   ├── index.html         # IDE UI
│   ├── styles.css         # IDE 스타일
│   └── assets/            # 아이콘 및 리소스
├── dist/                  # 빌드된 파일
├── examples/              # 예제 게임
├── docs/                  # 문서
├── package.json           # 프로젝트 설정 (ESM 모듈)
└── tsconfig.json          # TypeScript 설정 (ESM 모듈)
```

**모듈 시스템**: G-Engine은 ES Modules (ESM) 환경에서 실행됩니다. 모든 import/export 구문에 `.js` 확장자를 사용하며, Electron은 `.mjs` 확장자를 사용하여 ESM을 지원합니다.

## 🔧 빌드 및 배포

### 개발 빌드

```bash
# TypeScript 컴파일
yarn build

# 일렉트론 앱 빌드
yarn build:electron

# 일렉트론 개발 모드 실행
yarn dev:electron

# 웹 버전 빌드
yarn build:web
```

### 배포용 빌드

```bash
# 일렉트론 앱 패키징
yarn build:electron

# 생성된 파일: dist-electron/ 폴더
```

### 빌드 설정

`package.json`의 `build` 섹션에서 다음 설정을 조정할 수 있습니다:

- `appId`: 애플리케이션 식별자
- `productName`: 제품 이름
- `directories.output`: 출력 디렉토리
- `files`: 포함할 파일 목록
- 플랫폼별 설정 (Windows, macOS, Linux)

## 🧪 테스트

```bash
# 단위 테스트 실행
yarn test

# 전체 테스트 실행
yarn test:full

# 벤치마크 실행
yarn benchmark
```

## 📚 API 문서

### 핵심 클래스

#### Engine

게임 엔진의 메인 클래스입니다.

```typescript
import { Engine } from 'g-engine';

const engine = new Engine();
engine.start();
engine.stop();
```

#### GameObject

게임 내 모든 객체의 기본 클래스입니다.

```typescript
import { GameObject, Transform } from 'g-engine';

const player = new GameObject('Player');
player.addComponent(new Transform());
```

#### Transform

게임 객체의 위치, 회전, 크기를 관리합니다.

```typescript
import { Transform, Vector2 } from 'g-engine';

const transform = new Transform();
transform.position = new Vector2(100, 100);
transform.scale = new Vector2(2, 2);
```

## 🐛 문제 해결

### 일반적인 문제

#### 1. 일렉트론 IDE가 실행되지 않음

- `yarn build` 명령으로 먼저 프로젝트를 빌드하세요
- Node.js 버전이 18 이상인지 확인하세요
- 의존성이 올바르게 설치되었는지 확인하세요

#### 2. 게임 엔진 로드 실패

- `dist/` 폴더에 빌드된 파일이 있는지 확인하세요
- TypeScript 컴파일 오류가 없는지 확인하세요

#### 3. 모듈 로드 오류

- `package.json`의 `main` 필드가 올바른지 확인하세요
- ES 모듈과 CommonJS 모듈 호환성 문제일 수 있습니다

### 디버깅

- 개발자 도구를 열어 콘솔 오류를 확인하세요
- `yarn dev:electron` 명령으로 개발 모드에서 실행하세요
- 일렉트론 로그를 확인하세요

## 🤝 기여하기

1. 이 저장소를 포크하세요
2. 기능 브랜치를 생성하세요 (`git checkout -b feature/amazing-feature`)
3. 변경사항을 커밋하세요 (`git commit -m 'Add amazing feature'`)
4. 브랜치에 푸시하세요 (`git push origin feature/amazing-feature`)
5. Pull Request를 생성하세요

## 📄 라이선스

이 프로젝트는 MIT 라이선스 하에 배포됩니다. 자세한 내용은 [LICENSE](LICENSE) 파일을 참조하세요.

## 🙏 감사의 말

- [Electron](https://electronjs.org/) - 크로스 플랫폼 데스크톱 앱 프레임워크
- [TypeScript](https://www.typescriptlang.org/) - 타입 안전한 JavaScript
- [WebAssembly](https://webassembly.org/) - 고성능 웹 애플리케이션
- [Node.js](https://nodejs.org/) - JavaScript 런타임

## 📞 지원

문제가 있거나 질문이 있으시면 [Issues](https://github.com/your-username/g-engine/issues) 페이지에 문의해 주세요.

---

**G-Engine IDE**로 멋진 게임을 만들어보세요! 🎮✨
