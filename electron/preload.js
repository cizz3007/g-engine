const { contextBridge, ipcRenderer } = require('electron');

// 렌더러 프로세스에서 사용할 수 있는 API 노출
contextBridge.exposeInMainWorld('electronAPI', {
  // 파일 시스템 작업
  openFile: () => ipcRenderer.invoke('dialog:openFile'),
  openFolder: () => ipcRenderer.invoke('dialog:openFolder'),
  saveFile: (content, defaultPath) =>
    ipcRenderer.invoke('dialog:saveFile', content, defaultPath),

  // 개별 파일 관리
  saveFileContent: (filePath, content) =>
    ipcRenderer.invoke('file:save', filePath, content),
  openFileContent: filePath => ipcRenderer.invoke('file:open', filePath),
  checkFileExists: filePath => ipcRenderer.invoke('file:exists', filePath),
  readDirectory: dirPath => ipcRenderer.invoke('file:readDir', dirPath),

  // 프로젝트 관리
  createProject: projectData =>
    ipcRenderer.invoke('project:create', projectData),
  openProject: projectPath => ipcRenderer.invoke('project:open', projectPath),
  saveProject: projectData => ipcRenderer.invoke('project:save', projectData),

  // 게임 엔진 관련
  loadGameEngine: () => ipcRenderer.invoke('engine:load'),
  runGame: gameData => ipcRenderer.invoke('game:run', gameData),
  stopGame: () => ipcRenderer.invoke('game:stop'),

  // 설정
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: settings => ipcRenderer.invoke('settings:save'),

  // 앱 정보
  getAppInfo: () => ipcRenderer.invoke('app:info'),

  // 이벤트 리스너
  on: (channel, callback) => {
    ipcRenderer.on(channel, callback);
  },

  // 이벤트 리스너 제거
  removeAllListeners: channel => {
    ipcRenderer.removeAllListeners(channel);
  },
});
