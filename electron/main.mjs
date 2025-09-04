import { BrowserWindow, Menu, app, dialog, ipcMain } from 'electron';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// ESM에서 __dirname을 얻기 위한 설정
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      webSecurity: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: path.join(__dirname, 'assets', 'icon.svg'),
    titleBarStyle: 'default',
    show: false,
  });

  // 개발 환경에서는 Vite 개발 서버를 사용
  if (
    process.env['NODE_ENV'] === 'development' ||
    process.env['NODE_ENV'] !== 'production'
  ) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    // 프로덕션에서는 빌드된 파일을 로드
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  if (process.env['NODE_ENV'] === 'development') {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// 메뉴 템플릿
const template = [
  {
    label: '파일',
    submenu: [
      {
        label: '새 프로젝트',
        accelerator: 'CmdOrCtrl+N',
        click: () => {
          mainWindow.webContents.send('menu:new-project');
        },
      },
      {
        label: '프로젝트 열기',
        accelerator: 'CmdOrCtrl+O',
        click: () => {
          mainWindow.webContents.send('menu:open-project');
        },
      },
      {
        label: '프로젝트 저장',
        accelerator: 'CmdOrCtrl+S',
        click: () => {
          mainWindow.webContents.send('menu:save-project');
        },
      },
      { type: 'separator' },
      {
        label: '종료',
        accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
        click: () => {
          app.quit();
        },
      },
    ],
  },
  {
    label: '게임',
    submenu: [
      {
        label: '게임 실행',
        accelerator: 'F5',
        click: () => {
          mainWindow.webContents.send('menu:run-game');
        },
      },
      {
        label: '게임 중지',
        accelerator: 'Shift+F5',
        click: () => {
          mainWindow.webContents.send('menu:stop-game');
        },
      },
    ],
  },
  {
    label: '도구',
    submenu: [
      {
        label: '설정',
        accelerator: 'CmdOrCtrl+,',
        click: () => {
          mainWindow.webContents.send('menu:settings');
        },
      },
    ],
  },
  {
    label: '도움말',
    submenu: [
      {
        label: '정보',
        click: () => {
          mainWindow.webContents.send('menu:about');
        },
      },
    ],
  },
];

// macOS 메뉴 설정
if (process.platform === 'darwin') {
  template.unshift({
    label: app.getName(),
    submenu: [
      { role: 'about', label: `${app.getName()} 정보` },
      { type: 'separator' },
      { role: 'services', label: '서비스' },
      { type: 'separator' },
      { role: 'hide', label: `${app.getName()} 숨기기` },
      { role: 'hideothers', label: 'Hide Others' },
      { role: 'unhide', label: 'Show All' },
      { type: 'separator' },
      { role: 'quit', label: `${app.getName()} 종료` },
    ],
  });
}

const menu = Menu.buildFromTemplate(template);
Menu.setApplicationMenu(menu);

// IPC 핸들러 설정
ipcMain.handle('dialog:openFile', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'TypeScript Files', extensions: ['ts'] },
      { name: 'JavaScript Files', extensions: ['js'] },
      { name: 'JSON Files', extensions: ['json'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  return result;
});

ipcMain.handle('dialog:openFolder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
  });
  return result;
});

ipcMain.handle('dialog:saveFile', async (event, content, defaultPath) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultPath || 'game.ts',
    filters: [
      { name: 'TypeScript Files', extensions: ['ts'] },
      { name: 'JavaScript Files', extensions: ['js'] },
      { name: 'JSON Files', extensions: ['json'] },
    ],
  });

  if (!result.canceled && result.filePath) {
    try {
      fs.writeFileSync(result.filePath, content, 'utf8');
      return { success: true, filePath: result.filePath };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
  return { success: false };
});

// 개별 파일 저장
ipcMain.handle('file:save', async (event, filePath, content) => {
  try {
    // 디렉토리가 없으면 생성
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(filePath, content, 'utf8');
    return { success: true, filePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// 개별 파일 불러오기
ipcMain.handle('file:open', async (event, filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      return { success: true, content, filePath };
    } else {
      return { success: false, error: '파일을 찾을 수 없습니다.' };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// 파일 존재 여부 확인
ipcMain.handle('file:exists', async (event, filePath) => {
  try {
    return { success: true, exists: fs.existsSync(filePath) };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// 디렉토리 내용 읽기
ipcMain.handle('file:readDir', async (event, dirPath) => {
  try {
    if (fs.existsSync(dirPath)) {
      const items = fs.readdirSync(dirPath, { withFileTypes: true });
      const files = items.map(item => ({
        name: item.name,
        isDirectory: item.isDirectory(),
        path: path.join(dirPath, item.name),
      }));
      return { success: true, files };
    } else {
      return { success: false, error: '디렉토리를 찾을 수 없습니다.' };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('project:create', async (event, projectData) => {
  try {
    const projectPath = projectData.path;
    if (!fs.existsSync(projectPath)) {
      fs.mkdirSync(projectPath, { recursive: true });
    }

    // 기본 프로젝트 파일 생성
    const defaultFiles = {
      'game.ts': projectData.gameCode || '// 기본 게임 코드\n',
      'project.json': JSON.stringify(projectData, null, 2),
    };

    for (const [filename, content] of Object.entries(defaultFiles)) {
      fs.writeFileSync(path.join(projectPath, filename), content, 'utf8');
    }

    return { success: true, projectPath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('project:open', async (event, projectPath) => {
  try {
    if (fs.existsSync(projectPath)) {
      const projectFiles = fs.readdirSync(projectPath);
      const files = {};

      for (const file of projectFiles) {
        if (file.endsWith('.ts') || file.endsWith('.js')) {
          const filePath = path.join(projectPath, file);
          files[file] = fs.readFileSync(filePath, 'utf8');
        }
      }

      return { success: true, files, projectPath };
    }
    return { success: false, error: '프로젝트 폴더를 찾을 수 없습니다.' };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('project:save', async (event, projectData) => {
  try {
    const projectPath = projectData.path;
    if (!fs.existsSync(projectPath)) {
      fs.mkdirSync(projectPath, { recursive: true });
    }

    for (const [filename, content] of Object.entries(projectData.files)) {
      const filePath = path.join(projectPath, filename);
      fs.writeFileSync(filePath, content, 'utf8');
    }

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('engine:load', async () => {
  try {
    // 게임 엔진 로드 로직
    return { success: true, message: '게임 엔진이 로드되었습니다.' };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('game:run', async (event, gameData) => {
  try {
    // 게임 실행 로직
    return { success: true, message: '게임이 실행되었습니다.' };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('game:stop', async () => {
  try {
    // 게임 중지 로직
    return { success: true, message: '게임이 중지되었습니다.' };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('settings:get', async () => {
  try {
    const settingsPath = path.join(app.getPath('userData'), 'settings.json');
    if (fs.existsSync(settingsPath)) {
      const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
      return { success: true, settings };
    }
    return { success: true, settings: {} };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('settings:save', async (event, settings) => {
  try {
    const settingsPath = path.join(app.getPath('userData'), 'settings.json');
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf8');
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('app:info', async () => {
  return {
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform,
    arch: process.arch,
  };
});
