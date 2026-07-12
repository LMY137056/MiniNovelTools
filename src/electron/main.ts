import { app, BrowserWindow, shell } from 'electron';
import path from 'path';
import { startServer } from '../server/index';

let mainWindow: BrowserWindow | null = null;
const PORT = 3001;

async function createWindow() {
  // 启动后端服务器
  try {
    await startServer(PORT);
  } catch (err) {
    console.error('Failed to start server:', err);
  }

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'MiniNovelTools',
    backgroundColor: '#0a0908',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // 加载应用
  mainWindow.loadURL(`http://localhost:${PORT}`);

  // 外部链接在浏览器打开
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
