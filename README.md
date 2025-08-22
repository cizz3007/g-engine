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

### 🖥️ 통합 개발 환경 (IDE)

- **코드 에디터**: TypeScript/JavaScript 코드 편집
- **프로젝트 관리**: 프로젝트 생성, 열기, 저장
- **실시간 미리보기**: 게임 실행 및 디버깅
- **콘솔 시스템**: 로그 및 오류 출력
- **크로스 플랫폼**: Windows, macOS, Linux 지원

## 🚀 빠른 시작

### 필수 요구사항

- Node.js 18+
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

## 🏗️ 프로젝트 구조

```
g-engine/
├── src/                    # 소스 코드
│   ├── core/              # 핵심 엔진 컴포넌트
│   ├── input/             # 입력 처리 시스템
│   ├── math/              # 수학 유틸리티
│   ├── physics/           # 물리 엔진
│   └── simple/            # 예제 및 테스트
├── electron/              # 일렉트론 IDE
│   ├── main.js            # 메인 프로세스
│   ├── preload.js         # 프리로드 스크립트
│   ├── renderer.js        # 렌더러 프로세스
│   ├── index.html         # IDE UI
│   ├── styles.css         # IDE 스타일
│   └── assets/            # 아이콘 및 리소스
├── dist/                  # 빌드된 파일
├── examples/              # 예제 게임
├── docs/                  # 문서
└── package.json           # 프로젝트 설정
```

## 🔧 빌드 및 배포

### 개발 빌드

```bash
# TypeScript 컴파일
yarn build

# 일렉트론 앱 빌드
yarn build:electron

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
