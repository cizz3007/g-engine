// G-Engine IDE 렌더러 프로세스

// 전역 변수
let currentProject = null;
let gameEngine = null;
let isGameRunning = false;
let editor = null;

// DOM 요소 참조
const elements = {
  // 툴바
  newProjectBtn: document.getElementById('new-project-btn'),
  openProjectBtn: document.getElementById('open-project-btn'),
  saveProjectBtn: document.getElementById('save-project-btn'),
  runGameBtn: document.getElementById('run-game-btn'),
  stopGameBtn: document.getElementById('stop-game-btn'),
  settingsBtn: document.getElementById('settings-btn'),
  
  // 사이드바
  projectExplorer: document.getElementById('project-explorer'),
  propertiesPanel: document.getElementById('properties-panel'),
  
  // 메인 패널
  codeEditor: document.getElementById('code-editor'),
  gameView: document.getElementById('game-view'),
  
  // 하단 패널
  consoleOutput: document.getElementById('console-output'),
  
  // 모달
  newProjectModal: document.getElementById('new-project-modal'),
  settingsModal: document.getElementById('settings-modal')
};

// 앱 초기화
document.addEventListener('DOMContentLoaded', () => {
  initializeApp();
  setupEventListeners();
  loadSettings();
  logToConsole('G-Engine IDE가 시작되었습니다.', 'info');
});

function initializeApp() {
  // 기본 프로젝트 생성
  createDefaultProject();
  
  // 코드 에디터 설정
  setupCodeEditor();
  
  // 게임 뷰 초기화
  initializeGameView();
  
  // 게임 엔진 로드
  loadGameEngine();
}

function setupCodeEditor() {
  // 간단한 코드 에디터 구현
  elements.codeEditor.addEventListener('input', (e) => {
    if (currentProject) {
      currentProject.modified = true;
      updateProjectExplorer();
    }
  });
  
  // 기본 코드 설정
  elements.codeEditor.value = `// G-Engine 게임 코드
import { Engine, GameObject, Transform } from 'g-engine';

class Game {
  private engine: Engine;
  
  constructor() {
    this.engine = new Engine();
    this.init();
  }
  
  private init() {
    // 게임 초기화
    const player = new GameObject('Player');
    player.addComponent(new Transform());
    
    // 게임 루프 시작
    this.engine.start();
  }
}

// 게임 시작
new Game();
`;
}

function createDefaultProject() {
  currentProject = {
    name: '새 프로젝트',
    path: null,
    files: {
      'game.ts': elements.codeEditor.value
    },
    modified: false,
    created: new Date()
  };
  
  updateProjectExplorer();
}

async function loadGameEngine() {
  try {
    const result = await window.electronAPI.loadGameEngine();
    if (result.success) {
      gameEngine = result;
      logToConsole(result.message, 'success');
    } else {
      logToConsole('게임 엔진 로드 실패: ' + result.error, 'error');
    }
  } catch (error) {
    logToConsole('게임 엔진 로드 중 오류 발생: ' + error.message, 'error');
  }
}

function initializeGameView() {
  // 게임 뷰 초기화
  elements.gameView.innerHTML = '<div class="game-placeholder">게임 뷰</div>';
}

function setupEventListeners() {
  // 툴바 버튼 이벤트
  elements.newProjectBtn.addEventListener('click', () => {
    showNewProjectModal();
  });
  
  elements.openProjectBtn.addEventListener('click', async () => {
    await openProject();
  });
  
  elements.saveProjectBtn.addEventListener('click', async () => {
    await saveProject();
  });
  
  elements.runGameBtn.addEventListener('click', async () => {
    await runGame();
  });
  
  elements.stopGameBtn.addEventListener('click', async () => {
    await stopGame();
  });
  
  elements.settingsBtn.addEventListener('click', () => {
    showSettingsModal();
  });
  
  // 메뉴 이벤트 리스너
  window.electronAPI.on('menu:new-project', () => {
    showNewProjectModal();
  });
  
  window.electronAPI.on('menu:open-project', () => {
    openProject();
  });
  
  window.electronAPI.on('menu:save-project', () => {
    saveProject();
  });
  
  window.electronAPI.on('menu:run-game', () => {
    runGame();
  });
  
  window.electronAPI.on('menu:stop-game', () => {
    stopGame();
  });
  
  window.electronAPI.on('menu:settings', () => {
    showSettingsModal();
  });
  
  window.electronAPI.on('menu:about', () => {
    showAboutDialog();
  });
  
  // 모달 이벤트
  setupModalEvents();
}

function setupModalEvents() {
  // 새 프로젝트 모달
  const newProjectForm = document.getElementById('new-project-form');
  const newProjectName = document.getElementById('new-project-name');
  const newProjectPath = document.getElementById('new-project-path');
  const browsePathBtn = document.getElementById('browse-path-btn');
  
  if (browsePathBtn) {
    browsePathBtn.addEventListener('click', async () => {
      const result = await window.electronAPI.openFolder();
      if (result && !result.canceled && result.filePaths.length > 0) {
        newProjectPath.value = result.filePaths[0];
      }
    });
  }
  
  if (newProjectForm) {
    newProjectForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await createNewProject(newProjectName.value, newProjectPath.value);
      hideNewProjectModal();
    });
  }
  
  // 설정 모달
  const settingsForm = document.getElementById('settings-form');
  if (settingsForm) {
    settingsForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await saveSettings();
      hideSettingsModal();
    });
  }
}

async function createNewProject(name, path) {
  try {
    const projectData = {
      name: name,
      path: path,
      gameCode: elements.codeEditor.value,
      created: new Date()
    };
    
    const result = await window.electronAPI.createProject(projectData);
    if (result.success) {
      currentProject = {
        ...projectData,
        files: {
          'game.ts': projectData.gameCode
        },
        modified: false
      };
      
      updateProjectExplorer();
      logToConsole(`새 프로젝트 "${name}"이(가) 생성되었습니다.`, 'success');
    } else {
      logToConsole('프로젝트 생성 실패: ' + result.error, 'error');
    }
  } catch (error) {
    logToConsole('프로젝트 생성 중 오류 발생: ' + error.message, 'error');
  }
}

async function openProject() {
  try {
    const result = await window.electronAPI.openFolder();
    if (result && !result.canceled && result.filePaths.length > 0) {
      const projectPath = result.filePaths[0];
      const projectResult = await window.electronAPI.openProject(projectPath);
      
      if (projectResult.success) {
        currentProject = {
          name: path.basename(projectPath),
          path: projectPath,
          files: projectResult.files,
          modified: false,
          created: new Date()
        };
        
        // 코드 에디터에 파일 내용 로드
        if (projectResult.files['game.ts']) {
          elements.codeEditor.value = projectResult.files['game.ts'];
        }
        
        updateProjectExplorer();
        logToConsole(`프로젝트 "${currentProject.name}"이(가) 열렸습니다.`, 'success');
      } else {
        logToConsole('프로젝트 열기 실패: ' + projectResult.error, 'error');
      }
    }
  } catch (error) {
    logToConsole('프로젝트 열기 중 오류 발생: ' + error.message, 'error');
  }
}

async function saveProject() {
  if (!currentProject) {
    logToConsole('저장할 프로젝트가 없습니다.', 'warning');
    return;
  }
  
  try {
    // 현재 코드 에디터 내용을 파일에 저장
    currentProject.files['game.ts'] = elements.codeEditor.value;
    
    const projectData = {
      path: currentProject.path,
      files: currentProject.files
    };
    
    const result = await window.electronAPI.saveProject(projectData);
    if (result.success) {
      currentProject.modified = false;
      updateProjectExplorer();
      logToConsole('프로젝트가 저장되었습니다.', 'success');
    } else {
      logToConsole('프로젝트 저장 실패: ' + result.error, 'error');
    }
  } catch (error) {
    logToConsole('프로젝트 저장 중 오류 발생: ' + error.message, 'error');
  }
}

async function runGame() {
  if (isGameRunning) {
    logToConsole('게임이 이미 실행 중입니다.', 'warning');
    return;
  }
  
  try {
    const gameData = {
      code: elements.codeEditor.value,
      project: currentProject
    };
    
    const result = await window.electronAPI.runGame(gameData);
    if (result.success) {
      isGameRunning = true;
      elements.runGameBtn.disabled = true;
      elements.stopGameBtn.disabled = false;
      logToConsole(result.message, 'success');
      
      // 게임 뷰에 게임 실행 표시
      elements.gameView.innerHTML = '<div class="game-running">게임 실행 중...</div>';
    } else {
      logToConsole('게임 실행 실패: ' + result.error, 'error');
    }
  } catch (error) {
    logToConsole('게임 실행 중 오류 발생: ' + error.message, 'error');
  }
}

async function stopGame() {
  if (!isGameRunning) {
    logToConsole('실행 중인 게임이 없습니다.', 'warning');
    return;
  }
  
  try {
    const result = await window.electronAPI.stopGame();
    if (result.success) {
      isGameRunning = false;
      elements.runGameBtn.disabled = false;
      elements.stopGameBtn.disabled = true;
      logToConsole(result.message, 'success');
      
      // 게임 뷰 초기화
      initializeGameView();
    } else {
      logToConsole('게임 중지 실패: ' + result.error, 'error');
    }
  } catch (error) {
    logToConsole('게임 중지 중 오류 발생: ' + error.message, 'error');
  }
}

async function loadSettings() {
  try {
    const result = await window.electronAPI.getSettings();
    if (result.success) {
      // 설정 로드 및 적용
      console.log('설정 로드됨:', result.settings);
    }
  } catch (error) {
    logToConsole('설정 로드 중 오류 발생: ' + error.message, 'error');
  }
}

async function saveSettings() {
  try {
    const settings = {
      theme: 'dark',
      fontSize: 14,
      autoSave: true
    };
    
    const result = await window.electronAPI.saveSettings(settings);
    if (result.success) {
      logToConsole('설정이 저장되었습니다.', 'success');
    } else {
      logToConsole('설정 저장 실패: ' + result.error, 'error');
    }
  } catch (error) {
    logToConsole('설정 저장 중 오류 발생: ' + error.message, 'error');
  }
}

function updateProjectExplorer() {
  if (!currentProject) return;
  
  elements.projectExplorer.innerHTML = `
    <div class="project-header">
      <h3>${currentProject.name}</h3>
      ${currentProject.modified ? '<span class="modified-indicator">*</span>' : ''}
    </div>
    <div class="project-files">
      ${Object.keys(currentProject.files).map(file => `
        <div class="project-file" data-file="${file}">
          <i class="fas fa-file-code"></i>
          <span>${file}</span>
        </div>
      `).join('')}
    </div>
  `;
  
  // 파일 클릭 이벤트
  const fileElements = elements.projectExplorer.querySelectorAll('.project-file');
  fileElements.forEach(el => {
    el.addEventListener('click', () => {
      const fileName = el.dataset.file;
      if (currentProject.files[fileName]) {
        elements.codeEditor.value = currentProject.files[fileName];
        currentProject.modified = false;
        updateProjectExplorer();
      }
    });
  });
}

function showNewProjectModal() {
  elements.newProjectModal.style.display = 'flex';
}

function hideNewProjectModal() {
  elements.newProjectModal.style.display = 'none';
}

function showSettingsModal() {
  elements.settingsModal.style.display = 'flex';
}

function hideSettingsModal() {
  elements.settingsModal.style.display = 'none';
}

function showAboutDialog() {
  window.electronAPI.getAppInfo().then(info => {
    alert(`${info.name} v${info.version}\n\n고성능 게임 엔진을 위한 통합 개발 환경입니다.`);
  });
}

function logToConsole(message, type = 'info') {
  const timestamp = new Date().toLocaleTimeString();
  const logEntry = document.createElement('div');
  logEntry.className = `console-entry console-${type}`;
  logEntry.innerHTML = `[${timestamp}] ${message}`;
  
  elements.consoleOutput.appendChild(logEntry);
  elements.consoleOutput.scrollTop = elements.consoleOutput.scrollHeight;
  
  // 콘솔에도 출력
  console.log(`[${type.toUpperCase()}] ${message}`);
}

// 유틸리티 함수
function path() {
  return {
    basename: (filePath) => {
      return filePath.split(/[\\/]/).pop();
    }
  };
}
