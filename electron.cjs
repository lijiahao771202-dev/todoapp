const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

// 导入悬浮窗管理器
const FloatingWindowManager = require('./src/utils/FloatingWindowManager');

// 悬浮窗管理器实例
let floatingWindowManager = null;
let mainWindow = null;

// 初始化悬浮窗管理器
function initFloatingWindowManager(window) {
  // 传递主窗口引用给悬浮窗管理器
  floatingWindowManager = new FloatingWindowManager(window);
  
  // 注册悬浮窗相关的IPC处理程序
  ipcMain.on('show-task-floating-window', (event, taskId) => {
    if (taskId && typeof taskId === 'string') {
      floatingWindowManager.showTaskFloatingWindow(taskId);
    } else {
      console.error('无效的任务ID');
    }
  });
  
  ipcMain.on('close-all-floating-windows', () => {
    floatingWindowManager.closeAllFloatingWindows();
  });
  
  // 处理任务数据响应
  ipcMain.on('task-data-response', (event, response) => {
    if (response && response.requestId) {
      floatingWindowManager.handleTaskDataResponse(response.requestId, response);
    }
  });
  
  // 处理悬浮窗内部的IPC通信
  ipcMain.on('get-task-data', (event, taskId) => {
    if (window && !window.isDestroyed()) {
      console.log('electron.cjs: 收到悬浮窗任务数据请求，任务ID:', taskId);
      // 使用FloatingWindowManager的requestTaskData方法来获取任务数据
      if (floatingWindowManager) {
        floatingWindowManager.requestTaskData(taskId, event.sender);
      }
    }
  });
  
  ipcMain.on('close-floating-window', (event) => {
    // 查找并关闭对应的悬浮窗
    const webContents = event.sender;
    for (const [taskId, fwWindow] of floatingWindowManager.floatingWindows.entries()) {
      if (fwWindow && !fwWindow.isDestroyed() && fwWindow.webContents === webContents) {
        fwWindow.close();
        break;
      }
    }
  });
  
  ipcMain.on('toggle-task-complete', (event) => {
    // 查找对应的任务ID并转发到主窗口
    const webContents = event.sender;
    for (const [taskId, fwWindow] of floatingWindowManager.floatingWindows.entries()) {
      if (fwWindow && !fwWindow.isDestroyed() && fwWindow.webContents === webContents) {
        if (window && !window.isDestroyed()) {
          window.webContents.send('toggle-task-complete', taskId, true);
        }
        break;
      }
    }
  });
  
  // 支持悬浮窗拖动
  ipcMain.on('start-drag-window', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win) {
      win.startDragging();
    }
  });
}

// 移除原来的getTaskData函数，因为现在通过FloatingWindowManager的requestTaskData方法获取任务数据

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#000000',
    show: false
  });

  // 加载应用
  const isDev = process.env.NODE_ENV === 'development';
  
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist/index.html'));
  }

  // 窗口准备好后显示
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  return mainWindow;
}

app.whenReady().then(() => {
  mainWindow = createWindow();
  // 初始化悬浮窗管理器
  initFloatingWindowManager(mainWindow);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // 关闭所有悬浮窗
  if (floatingWindowManager) {
    floatingWindowManager.closeAllFloatingWindows();
  }
  
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// 安全设置
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (event, navigationUrl) => {
    event.preventDefault();
  });
});

// 注册get-task-data处理程序，供悬浮窗和其他组件使用
ipcMain.handle('get-task-data', async (event, taskId) => {
  return await getTaskData(taskId);
});

// 主进程监听任务数据请求
ipcMain.on('request-task-data', (event, taskId) => {
  // 转发给主窗口获取任务数据
  if (mainWindow && mainWindow.webContents) {
    mainWindow.webContents.send('request-task-data', taskId);
  }
});

// 任务状态切换
ipcMain.handle('toggle-task-complete', async (event, taskId) => {
  try {
    // 向主窗口发送任务状态切换请求
    const mainWindow = BrowserWindow.getAllWindows().find(win => win.id === 1);
    if (mainWindow) {
      mainWindow.webContents.send('toggle-task-complete', taskId);
      return { success: true };
    } else {
      throw new Error('主窗口未找到');
    }
  } catch (error) {
    console.error('切换任务状态失败:', error);
    throw error;
  }
});

// 任务标题更新
ipcMain.handle('update-task-title', async (event, taskId, title) => {
  try {
    // 向主窗口发送任务标题更新请求
    const mainWindow = BrowserWindow.getAllWindows().find(win => win.id === 1);
    if (mainWindow) {
      mainWindow.webContents.send('update-task-title', { taskId, title });
      return { success: true };
    } else {
      throw new Error('主窗口未找到');
    }
  } catch (error) {
    console.error('更新任务标题失败:', error);
    throw error;
  }
});

// 移除悬浮窗相关功能