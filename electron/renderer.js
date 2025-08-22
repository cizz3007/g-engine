// G-Engine IDE 렌더러 프로세스

// 전역 변수
let currentProject = null;
let gameEngine = null;
let isGameRunning = false;
let editor = null;
let openFiles = new Map(); // 열린 파일들을 관리
let currentFile = null; // 현재 편집 중인 파일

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

  // 에디터 관련
  saveFileBtn: document.getElementById('save-file-btn'),
  saveFileAsBtn: document.getElementById('save-file-as-btn'),
  tabTitle: document.getElementById('tab-title'),

  // 속성 패널
  fileName: document.getElementById('file-name'),
  filePath: document.getElementById('file-path'),
  fileModified: document.getElementById('file-modified'),

  // 하단 패널
  consoleOutput: document.getElementById('console-output'),
  clearConsoleBtn: document.getElementById('clear-console-btn'),

  // 모달
  newProjectModal: document.getElementById('new-project-modal'),
  settingsModal: document.getElementById('settings-modal'),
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
  elements.codeEditor.addEventListener('input', e => {
    if (currentFile) {
      currentFile.modified = true;
      currentFile.content = e.target.value;
      updateProjectExplorer();
      updateTabTitle();
      updatePropertiesPanel();
    }
  });

  // 기본 코드 설정
  const defaultCode = `// G-Engine 게임 코드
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
new Game();`;

  // 기본 파일 생성
  createNewFile('game.ts', defaultCode);

  // 속성 패널 초기화
  updatePropertiesPanel();
}

function createDefaultProject() {
  currentProject = {
    name: '새 프로젝트',
    path: null,
    files: {},
    modified: false,
    created: new Date(),
  };

  updateProjectExplorer();
}

// 새 파일 생성
function createNewFile(fileName, content = '') {
  const file = {
    name: fileName,
    path: null,
    content: content,
    modified: false,
    created: new Date(),
  };

  openFiles.set(fileName, file);
  currentFile = file;

  // 코드 에디터에 내용 로드
  elements.codeEditor.value = content;

  updateProjectExplorer();
  updateTabTitle();
  updatePropertiesPanel();
}

// 파일 열기
async function openFile(filePath) {
  try {
    const result = await window.electronAPI.openFileContent(filePath);
    if (result.success) {
      const fileName = path.basename(filePath);
      const file = {
        name: fileName,
        path: filePath,
        content: result.content,
        modified: false,
        created: new Date(),
      };

      openFiles.set(fileName, file);
      currentFile = file;

      // 코드 에디터에 내용 로드
      elements.codeEditor.value = result.content;

      updateProjectExplorer();
      updateTabTitle();
      updatePropertiesPanel();
      logToConsole(`파일 "${fileName}"이(가) 열렸습니다.`, 'success');
    } else {
      logToConsole('파일 열기 실패: ' + result.error, 'error');
    }
  } catch (error) {
    logToConsole('파일 열기 중 오류 발생: ' + error.message, 'error');
  }
}

// 파일 저장
async function saveFile(file = currentFile) {
  if (!file) {
    logToConsole('저장할 파일이 없습니다.', 'warning');
    return;
  }

  try {
    let filePath = file.path;

    // 파일 경로가 없으면 저장 대화상자 표시
    if (!filePath) {
      const result = await window.electronAPI.saveFile(file.content, file.name);
      if (result.success) {
        filePath = result.filePath;
        file.path = filePath;
        logToConsole(`파일이 "${filePath}"에 저장되었습니다.`, 'success');
      } else {
        logToConsole('파일 저장 실패: ' + result.error, 'error');
        return;
      }
    } else {
      // 기존 파일에 저장
      const result = await window.electronAPI.saveFileContent(
        filePath,
        file.content
      );
      if (result.success) {
        logToConsole(`파일이 "${filePath}"에 저장되었습니다.`, 'success');
      } else {
        logToConsole('파일 저장 실패: ' + result.error, 'error');
        return;
      }
    }

    file.modified = false;
    updateProjectExplorer();
    updateTabTitle();
    updatePropertiesPanel();
  } catch (error) {
    logToConsole('파일 저장 중 오류 발생: ' + error.message, 'error');
  }
}

// 파일을 다른 이름으로 저장
async function saveFileAs(file = currentFile) {
  if (!file) {
    logToConsole('저장할 파일이 없습니다.', 'warning');
    return;
  }

  try {
    const result = await window.electronAPI.saveFile(file.content, file.name);
    if (result.success) {
      file.path = result.filePath;
      file.modified = false;
      updateProjectExplorer();
      updateTabTitle();
      logToConsole(`파일이 "${result.filePath}"에 저장되었습니다.`, 'success');
    } else {
      logToConsole('파일 저장 실패: ' + result.error, 'error');
    }
  } catch (error) {
    logToConsole('파일 저장 중 오류 발생: ' + error.message, 'error');
  }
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

  // 파일 관리 버튼 이벤트
  elements.saveFileBtn.addEventListener('click', async () => {
    await saveFile();
  });

  elements.saveFileAsBtn.addEventListener('click', async () => {
    await saveFileAs();
  });

  // 콘솔 지우기 버튼
  elements.clearConsoleBtn.addEventListener('click', () => {
    elements.consoleOutput.innerHTML = '';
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

  // 키보드 단축키
  setupKeyboardShortcuts();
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
    newProjectForm.addEventListener('submit', async e => {
      e.preventDefault();
      await createNewProject(newProjectName.value, newProjectPath.value);
      hideNewProjectModal();
    });
  }

  // 설정 모달
  const settingsForm = document.getElementById('settings-form');
  if (settingsForm) {
    settingsForm.addEventListener('submit', async e => {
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
      created: new Date(),
    };

    const result = await window.electronAPI.createProject(projectData);
    if (result.success) {
      currentProject = {
        ...projectData,
        files: {
          'game.ts': projectData.gameCode,
        },
        modified: false,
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
          created: new Date(),
        };

        // 열린 파일들 초기화
        openFiles.clear();

        // 프로젝트 파일들을 열린 파일 목록에 추가
        for (const [fileName, content] of Object.entries(projectResult.files)) {
          const file = {
            name: fileName,
            path: path.join(projectPath, fileName),
            content: content,
            modified: false,
            created: new Date(),
          };
          openFiles.set(fileName, file);
        }

        // 첫 번째 파일을 현재 파일로 설정
        const firstFile = openFiles.values().next().value;
        if (firstFile) {
          currentFile = firstFile;
          elements.codeEditor.value = firstFile.content;
        }

        updateProjectExplorer();
        updateTabTitle();
        updatePropertiesPanel();
        logToConsole(
          `프로젝트 "${currentProject.name}"이(가) 열렸습니다.`,
          'success'
        );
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
    // 현재 열린 파일들을 프로젝트에 저장
    for (const file of openFiles.values()) {
      if (file.modified) {
        await saveFile(file);
      }
    }

    // 프로젝트 정보 저장
    const projectData = {
      path: currentProject.path,
      files: Object.fromEntries(
        Array.from(openFiles.entries()).map(([name, file]) => [
          name,
          file.content,
        ])
      ),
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
      project: currentProject,
    };

    const result = await window.electronAPI.runGame(gameData);
    if (result.success) {
      isGameRunning = true;
      elements.runGameBtn.disabled = true;
      elements.stopGameBtn.disabled = false;
      logToConsole(result.message, 'success');

      // 게임 뷰에 게임 실행 표시
      elements.gameView.innerHTML =
        '<div class="game-running">게임 실행 중...</div>';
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
      autoSave: true,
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
      ${Array.from(openFiles.values())
        .map(
          file => `
        <div class="project-file ${file === currentFile ? 'active' : ''}" data-file="${file.name}">
          <i class="fas fa-file-code"></i>
          <span>${file.name}</span>
          ${file.modified ? '<span class="modified-dot">•</span>' : ''}
        </div>
      `
        )
        .join('')}
    </div>
  `;

  // 파일 클릭 이벤트
  const fileElements =
    elements.projectExplorer.querySelectorAll('.project-file');
  fileElements.forEach(el => {
    el.addEventListener('click', () => {
      const fileName = el.dataset.file;
      const file = openFiles.get(fileName);
      if (file) {
        currentFile = file;
        elements.codeEditor.value = file.content;
        updateProjectExplorer();
        updateTabTitle();
        updatePropertiesPanel();
      }
    });
  });
}

// 탭 제목 업데이트
function updateTabTitle() {
  if (currentFile) {
    const title = currentFile.modified
      ? `${currentFile.name}*`
      : currentFile.name;
    elements.tabTitle.textContent = title;
    document.title = `${title} - G-Engine IDE`;
  } else {
    elements.tabTitle.textContent = 'game.ts';
    document.title = 'G-Engine IDE';
  }
}

// 속성 패널 업데이트
function updatePropertiesPanel() {
  if (currentFile) {
    elements.fileName.textContent = currentFile.name;
    elements.filePath.textContent = currentFile.path || '저장되지 않음';
    elements.fileModified.textContent = currentFile.modified ? '예' : '아니오';
  } else {
    elements.fileName.textContent = '-';
    elements.filePath.textContent = '-';
    elements.fileModified.textContent = '-';
  }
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
    alert(
      `${info.name} v${info.version}\n\n고성능 게임 엔진을 위한 통합 개발 환경입니다.`
    );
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
    basename: filePath => {
      return filePath.split(/[\\/]/).pop();
    },
    join: (...paths) => {
      return paths.join('/').replace(/\\/g, '/'); // 윈도우 경로 표준화
    },
  };
}

// 키보드 단축키 설정
function setupKeyboardShortcuts() {
  document.addEventListener('keydown', e => {
    // Ctrl+S: 파일 저장
    if (e.ctrlKey && e.key === 's') {
      e.preventDefault();
      saveFile();
    }

    // Ctrl+Shift+S: 다른 이름으로 저장
    if (e.ctrlKey && e.shiftKey && e.key === 'S') {
      e.preventDefault();
      saveFileAs();
    }

    // Ctrl+O: 프로젝트 열기
    if (e.ctrlKey && e.key === 'o') {
      e.preventDefault();
      openProject();
    }

    // Ctrl+N: 새 프로젝트
    if (e.ctrlKey && e.key === 'n') {
      e.preventDefault();
      showNewProjectModal();
    }

    // F5: 게임 실행
    if (e.key === 'F5') {
      e.preventDefault();
      runGame();
    }

    // Shift+F5: 게임 중지
    if (e.shiftKey && e.key === 'F5') {
      e.preventDefault();
      stopGame();
    }
  });
}
