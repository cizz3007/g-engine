# GameMaker 엔진 분석 및 G-Engine 구현 계획

## 🎯 GameMaker 핵심 개념 분석

### 1. 게임 오브젝트 시스템 (Game Objects)

#### 1.1 기본 구조

- **Object**: 게임의 모든 엔티티의 기본 클래스
- **Instance**: Object의 실행 중인 인스턴스
- **Parent-Child 관계**: 상속과 계층 구조
- **Variables**: 인스턴스 변수 (local, global)

#### 1.2 이벤트 시스템

- **Create Event**: 인스턴스 생성 시 실행
- **Step Event**: 매 프레임 실행 (Begin, Normal, End)
- **Draw Event**: 렌더링 시 실행 (Begin, Normal, End, GUI)
- **Alarm Event**: 타이머 기반 실행
- **Collision Event**: 충돌 감지 시 실행
- **Input Events**: 키보드, 마우스, 터치 입력

#### 1.3 컴포넌트 시스템

- **Sprites**: 시각적 표현
- **Sounds**: 오디오 리소스
- **Paths**: 이동 경로
- **Timelines**: 시간 기반 애니메이션

### 2. 스프라이트 시스템 (Sprites)

#### 2.1 기본 속성

- **Image**: 텍스처/이미지 데이터
- **Origin**: 회전/스케일 기준점
- **Bounding Box**: 충돌 감지 영역
- **Sub-images**: 애니메이션 프레임

#### 2.2 고급 기능

- **Sprite Strips**: 스프라이트 시트
- **9-Slice Scaling**: UI 스케일링
- **Blend Modes**: 렌더링 블렌딩
- **Alpha Channels**: 투명도 처리

### 3. 룸 시스템 (Rooms)

#### 3.1 룸 구조

- **Backgrounds**: 배경 레이어
- **Tiles**: 타일맵 시스템
- **Instances**: 룸 내 오브젝트 배치
- **Views**: 카메라/뷰포트

#### 3.2 룸 관리

- **Room Transitions**: 룸 전환 효과
- **Persistence**: 룸 간 데이터 유지
- **Room Creation Code**: 룸별 초기화 스크립트

### 4. 스크립트 시스템 (Scripts)

#### 4.1 함수 정의

- **Built-in Functions**: 내장 함수들
- **Custom Functions**: 사용자 정의 함수
- **Function Overloading**: 매개변수 오버로딩

#### 4.2 스크립트 구조

- **Arguments**: 매개변수 처리
- **Return Values**: 반환값
- **Variable Scope**: 변수 범위
- **Code Reusability**: 코드 재사용성

### 5. 변수 시스템 (Variables)

#### 5.1 변수 타입

- **Numbers**: 정수, 실수
- **Strings**: 문자열
- **Booleans**: 불린값
- **Arrays**: 배열 (1D, 2D)
- **Structs**: 구조체
- **Enums**: 열거형

#### 5.2 변수 범위

- **Instance Variables**: 인스턴스별 변수
- **Global Variables**: 전역 변수
- **Local Variables**: 함수 내 지역 변수
- **Built-in Variables**: 시스템 내장 변수

### 6. 수학 및 물리 시스템

#### 6.1 수학 함수

- **Trigonometry**: 삼각함수
- **Vector Math**: 벡터 연산
- **Random Functions**: 난수 생성
- **Interpolation**: 보간 함수

#### 6.2 물리 시스템

- **Gravity**: 중력
- **Friction**: 마찰력
- **Collision Detection**: 충돌 감지
- **Physics Properties**: 물리 속성

### 7. 오디오 시스템 (Audio)

#### 7.1 사운드 관리

- **Sound Assets**: 오디오 파일
- **Audio Groups**: 오디오 그룹
- **Volume Control**: 볼륨 조절
- **3D Audio**: 공간 오디오

#### 7.2 음악 시스템

- **Music Tracks**: 음악 트랙
- **Playlists**: 재생 목록
- **Crossfading**: 크로스페이딩
- **Audio Streaming**: 스트리밍

### 8. 입력 시스템 (Input)

#### 8.1 키보드 입력

- **Key States**: 키 상태 (pressed, released)
- **Key Mapping**: 키 매핑
- **Text Input**: 텍스트 입력

#### 8.2 마우스 입력

- **Mouse Position**: 마우스 위치
- **Mouse Buttons**: 마우스 버튼
- **Mouse Wheel**: 마우스 휠

#### 8.3 터치/게임패드

- **Touch Events**: 터치 이벤트
- **Gamepad Support**: 게임패드 지원
- **Multi-touch**: 멀티터치

### 9. 렌더링 시스템 (Rendering)

#### 9.1 2D 렌더링

- **Sprite Drawing**: 스프라이트 그리기
- **Primitive Shapes**: 기본 도형
- **Text Rendering**: 텍스트 렌더링
- **Particle Systems**: 파티클 시스템

#### 9.2 렌더링 최적화

- **Sprite Batching**: 스프라이트 배칭
- **Texture Atlases**: 텍스처 아틀라스
- **Culling**: 뷰포트 컬링
- **LOD Systems**: 레벨 오브 디테일

### 10. 성능 최적화 시스템

#### 10.1 메모리 관리

- **Object Pooling**: 오브젝트 풀링
- **Resource Management**: 리소스 관리
- **Garbage Collection**: 가비지 컬렉션 최적화

#### 10.2 CPU 최적화

- **Spatial Partitioning**: 공간 분할
- **Update Frequency**: 업데이트 빈도 조절
- **Lazy Loading**: 지연 로딩
- **Multi-threading**: 멀티스레딩

## 🚀 G-Engine 구현 우선순위

### Phase 1: 핵심 시스템 (현재 진행 중)

- [x] Engine 클래스 (싱글톤)
- [x] GameLoop (고성능 게임 루프)
- [x] GameObject (기본 엔티티)
- [x] Component 시스템
- [x] Transform 컴포넌트
- [x] Vector2 수학 클래스

### Phase 2: 기본 기능

- [ ] SceneManager (룸 시스템)
- [ ] InputManager (입력 처리)
- [ ] AudioManager (오디오 시스템)
- [ ] Renderer (2D 렌더링)
- [ ] ResourceManager (리소스 관리)

### Phase 3: 고급 기능

- [ ] 이벤트 시스템
- [ ] 충돌 감지 시스템
- [ ] 파티클 시스템
- [ ] 애니메이션 시스템
- [ ] UI 시스템

### Phase 4: 최적화 및 고급 기능

- [ ] WebAssembly 통합
- [ ] 멀티스레딩 지원
- [ ] 고급 렌더링 파이프라인
- [ ] 물리 엔진 통합

## 💡 구현 전략

### 1. 점진적 개발

- 각 시스템을 독립적으로 개발
- 단위 테스트로 안정성 확보
- 성능 벤치마크로 최적화 검증

### 2. GameMaker 호환성

- GameMaker의 API 구조를 참고
- TypeScript의 타입 안전성 활용
- Node.js 환경에 최적화

### 3. 성능 중심 설계

- 메모리 할당 최소화
- CPU 사용률 최적화
- WebAssembly로 핵심 로직 가속

이 분석을 바탕으로 G-Engine을 체계적으로 개발해 나가겠습니다! 🎮✨
