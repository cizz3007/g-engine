import { Engine, GameObject, Transform, Camera, CameraManager, Vector2, EventManager } from '../src/index.js';

/**
 * 카메라 시스템 예제
 * 게임 오브젝트를 따라가는 카메라와 다양한 카메라 효과를 보여줍니다
 */
export function createCameraExample() {
  console.log('🎥 카메라 시스템 예제를 시작합니다!');

  try {
    // 엔진 인스턴스 가져오기
    const engine = Engine.getInstance();
    
    // 이벤트 매니저 가져오기
    const eventManager = engine.getEventManager();
    
    // 카메라 매니저 생성
    const cameraManager = new CameraManager(eventManager);

    // 메인 카메라 생성
    const mainCamera = new Camera();
    mainCamera.viewportWidth = 800;
    mainCamera.viewportHeight = 600;
    mainCamera.setZoom(1.0);
    
    // 카메라 매니저에 추가
    cameraManager.addCamera('main', mainCamera);

    // 플레이어 오브젝트 생성
    const player = new GameObject('Player');
    const playerTransform = player.getComponent(Transform);
    if (playerTransform) {
      playerTransform.position = new Vector2(100, 100);
    }

    // 카메라가 플레이어를 따라가도록 설정
    mainCamera.setTarget(player, new Vector2(0, -50)); // 플레이어 위쪽에 위치

    // 렌더러에 활성 카메라 설정
    const renderer = engine.getRenderer();
    if (renderer) {
      renderer.setActiveCamera(mainCamera);
    }

    // 카메라 효과 테스트
    setTimeout(() => {
      console.log('🔍 줌 인 효과');
      mainCamera.zoomIn(1.5);
    }, 1000);

    setTimeout(() => {
      console.log('🔍 줌 아웃 효과');
      mainCamera.zoomOut(1.5);
    }, 2000);

    setTimeout(() => {
      console.log('🔄 회전 효과');
      mainCamera.rotate(Math.PI / 4); // 45도 회전
    }, 3000);

    setTimeout(() => {
      console.log('📳 흔들림 효과');
      mainCamera.startShake(10, 1.0); // 강도 10, 1초간
    }, 4000);

    setTimeout(() => {
      console.log('🎯 카메라 리셋');
      mainCamera.reset();
    }, 5000);

    // 플레이어 이동 시뮬레이션
    let time = 0;
    const moveInterval = setInterval(() => {
      time += 0.016; // 약 60fps
      
      if (playerTransform) {
        // 원형 운동
        const radius = 150;
        playerTransform.position.x = 400 + Math.cos(time) * radius;
        playerTransform.position.y = 300 + Math.sin(time) * radius;
      }
    }, 16);

    // 10초 후 정리
    setTimeout(() => {
      clearInterval(moveInterval);
      cameraManager.cleanup();
      console.log('🎥 카메라 시스템 예제가 완료되었습니다!');
    }, 10000);

    return {
      engine,
      cameraManager,
      mainCamera,
      player
    };

  } catch (error) {
    console.error('카메라 시스템 예제 실행 중 오류 발생:', error);
    throw error;
  }
}

/**
 * 다중 카메라 예제
 * 여러 카메라 간의 전환을 보여줍니다
 */
export function createMultiCameraExample() {
  console.log('🎥 다중 카메라 시스템 예제를 시작합니다!');

  try {
    const engine = Engine.getInstance();
    const eventManager = engine.getEventManager();
    const cameraManager = new CameraManager(eventManager);

    // 메인 카메라
    const mainCamera = new Camera();
    mainCamera.viewportWidth = 800;
    mainCamera.viewportHeight = 600;
    cameraManager.addCamera('main', mainCamera);

    // 오버헤드 카메라 (위에서 내려다보는 시점)
    const overheadCamera = new Camera();
    overheadCamera.viewportWidth = 800;
    overheadCamera.viewportHeight = 600;
    overheadCamera.setZoom(0.8);
    overheadCamera.setRotation(Math.PI / 6); // 30도 회전
    cameraManager.addCamera('overhead', overheadCamera);

    // 클로즈업 카메라
    const closeupCamera = new Camera();
    closeupCamera.viewportWidth = 800;
    closeupCamera.viewportHeight = 600;
    closeupCamera.setZoom(2.0);
    cameraManager.addCamera('closeup', closeupCamera);

    // 플레이어 오브젝트
    const player = new GameObject('Player');
    const playerTransform = player.getComponent(Transform);
    if (playerTransform) {
      playerTransform.position = new Vector2(400, 300);
    }

    // 모든 카메라가 플레이어를 따라가도록 설정
    mainCamera.setTarget(player);
    overheadCamera.setTarget(player, new Vector2(0, -100));
    closeupCamera.setTarget(player, new Vector2(0, 0));

    // 렌더러에 활성 카메라 설정
    const renderer = engine.getRenderer();
    if (renderer) {
      renderer.setActiveCamera(mainCamera);
    }

    // 카메라 전환 시퀀스
    setTimeout(() => {
      console.log('🔄 오버헤드 카메라로 전환');
      cameraManager.transitionToCamera('overhead', 1.0);
    }, 2000);

    setTimeout(() => {
      console.log('🔄 클로즈업 카메라로 전환');
      cameraManager.transitionToCamera('closeup', 1.0);
    }, 4000);

    setTimeout(() => {
      console.log('🔄 메인 카메라로 전환');
      cameraManager.transitionToCamera('main', 1.0);
    }, 6000);

    setTimeout(() => {
      console.log('📳 모든 카메라에 흔들림 효과');
      cameraManager.shakeAll(15, 2.0);
    }, 8000);

    // 12초 후 정리
    setTimeout(() => {
      cameraManager.cleanup();
      console.log('🎥 다중 카메라 시스템 예제가 완료되었습니다!');
    }, 12000);

    return {
      engine,
      cameraManager,
      mainCamera,
      overheadCamera,
      closeupCamera,
      player
    };

  } catch (error) {
    console.error('다중 카메라 시스템 예제 실행 중 오류 발생:', error);
    throw error;
  }
}

// 예제 실행
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log('🎥 카메라 시스템 예제를 실행합니다...');
  
  // 단일 카메라 예제
  createCameraExample();
  
  // 다중 카메라 예제 (약간의 지연 후)
  setTimeout(() => {
    createMultiCameraExample();
  }, 15000);
}
