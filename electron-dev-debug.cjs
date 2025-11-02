const { app, BrowserWindow, screen, Menu, ipcMain } = require('electron');
const path = require('path');
const FloatingWindowManager = require('./FloatingWindowManager.cjs');

// 设置应用名称
app.setName('TodoApp');

// 创建悬浮窗管理器实例
let floatingWindowManager = null;

function createWindow() {
  console.log('🚀 创建Electron窗口...');
  
  // 获取屏幕信息
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;
  
  console.log(`📱 屏幕尺寸: ${width}x${height}`);
  
  // 创建窗口，确保在屏幕中央
  const mainWindow = new BrowserWindow({
    width: Math.min(1200, width - 100),
    height: Math.min(800, height - 100),
    x: Math.floor((width - Math.min(1200, width - 100)) / 2),
    y: Math.floor((height - Math.min(800, height - 100)) / 2),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      devTools: true,
      webSecurity: false // 禁用安全策略以便调试
    },
    titleBarStyle: 'default',
    show: true,
    center: true,
    title: 'TodoApp',
    minimizable: true,
    maximizable: true,
    closable: true,
    alwaysOnTop: false,
    skipTaskbar: false,
    frame: true,
    transparent: false
  });

  console.log('📍 窗口对象创建成功');
  console.log(`🪟 窗口位置: x=${mainWindow.getPosition()[0]}, y=${mainWindow.getPosition()[1]}`);
  console.log(`🪟 窗口大小: ${mainWindow.getSize()[0]}x${mainWindow.getSize()[1]}`);

  // 强制窗口显示在最前面并聚焦
  mainWindow.once('ready-to-show', () => {
    console.log('🎨 窗口准备显示');
    
    // 确保窗口可见
    mainWindow.show();
    mainWindow.focus();
    mainWindow.moveTop();
    
    // 激活应用
    app.focus();
    
    console.log('✅ 窗口已显示并聚焦');
    console.log(`🔍 当前窗口状态: visible=${mainWindow.isVisible()}, focused=${mainWindow.isFocused()}`);
  });

  // 监听窗口显示事件
  mainWindow.on('show', () => {
    console.log('👀 窗口已显示事件触发');
    console.log(`🔍 显示状态: visible=${mainWindow.isVisible()}`);
  });
  
  mainWindow.on('focus', () => {
    console.log('🎯 窗口已聚焦事件触发');
    console.log(`🔍 聚焦状态: focused=${mainWindow.isFocused()}`);
  });

  // 创建菜单栏
  const template = [
    {
      label: 'TodoApp',
      submenu: [
        { label: '关于 TodoApp', role: 'about' },
        { type: 'separator' },
        { label: '隐藏 TodoApp', accelerator: 'Command+H', role: 'hide' },
        { label: '隐藏其他', accelerator: 'Command+Alt+H', role: 'hideothers' },
        { label: '显示全部', role: 'unhide' },
        { type: 'separator' },
        { label: '退出', accelerator: 'Command+Q', click: () => { app.quit(); } }
      ]
    },
    {
      label: '窗口',
      submenu: [
        { label: '最小化', accelerator: 'Command+M', role: 'minimize' },
        { label: '关闭', accelerator: 'Command+W', role: 'close' },
        { type: 'separator' },
        { label: '前置全部', role: 'front' }
      ]
    },
    {
      label: '调试',
      submenu: [
        { label: '刷新', accelerator: 'Command+R', click: () => { mainWindow.reload(); } },
        { label: '强制刷新', accelerator: 'Command+Shift+R', click: () => { mainWindow.webContents.reloadIgnoringCache(); } },
        { label: '开发者工具', accelerator: 'Command+Option+I', click: () => { mainWindow.webContents.openDevTools(); } }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);

  // 直接加载开发版本
  const devUrl = 'http://localhost:5173';
  console.log('🌐 直接加载开发版本...');
  mainWindow.loadURL(devUrl);

  // 初始化悬浮窗管理器
  floatingWindowManager = new FloatingWindowManager();
  floatingWindowManager.init(mainWindow);
  
  // 页面加载完成后的处理
  mainWindow.webContents.on('did-finish-load', () => {
    console.log('📄 页面加载完成');
    console.log(`🔍 页面标题: ${mainWindow.webContents.getTitle()}`);
    console.log(`🔍 页面URL: ${mainWindow.webContents.getURL()}`);
    
    // 立即显示开发者工具
    setTimeout(() => {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
      console.log('🔧 开发者工具已打开');
    }, 1000);
  });

  // 错误处理
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('❌ 页面加载失败:', errorCode, errorDescription);
    mainWindow.webContents.openDevTools();
  });
  
  mainWindow.webContents.on('crashed', () => {
    console.error('💥 渲染进程崩溃');
  });
  
  mainWindow.webContents.on('unresponsive', () => {
    console.error('⏰ 页面无响应');
  });
  
  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`📄 页面控制台 [${level}]: ${message}`);
  });

  // 监听网络错误
  mainWindow.webContents.on('did-fail-provisional-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('❌ 临时加载失败:', errorCode, errorDescription, validatedURL);
  });

  return mainWindow;
}

app.whenReady().then(() => {
  console.log('🎯 Electron应用准备就绪');
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      console.log('🔄 重新创建窗口');
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  console.log('🏁 所有窗口已关闭');
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('ready', () => {
  console.log('📱 应用完全启动');
});

// 监听显示悬浮窗请求
ipcMain.handle('show-task-floating-window', async (event, taskId) => {
  console.log('收到显示悬浮窗请求，任务ID:', taskId);
  try {
    // 直接调用悬浮窗管理器显示悬浮窗（已在init中设置了mainWindow）
    const result = floatingWindowManager.showTaskFloatingWindow(taskId);
    return result;
  } catch (error) {
    console.error('显示悬浮窗失败:', error);
    return { success: false, error: error.message };
  }
});

// 处理任务数据响应
ipcMain.on('task-data-response', (event, response) => {
  console.log('收到任务数据响应:', response);
  if (response && response.requestId) {
    // 通过悬浮窗管理器处理响应
    floatingWindowManager.handleTaskDataResponse(response.requestId, response);
  }
});

// 处理任务数据请求（用于向后兼容）
ipcMain.handle('get-task-data', async (event, taskId) => {
  console.log('收到任务数据请求，任务ID:', taskId);
  try {
    const mainWindow = BrowserWindow.getAllWindows()[0];
    if (!mainWindow || mainWindow.isDestroyed()) {
      console.error('主窗口不可用');
      return { success: false, error: '主窗口不可用' };
    }
    
    // 转发任务数据请求到主窗口
    mainWindow.webContents.send('get-task-data', taskId);
    return { success: true, message: '任务数据请求已转发' };
  } catch (error) {
    console.error('处理任务数据请求失败:', error);
    return { success: false, error: error.message };
  }
});

// 处理任务完成状态切换
ipcMain.handle('toggle-task-complete', async (event, taskId) => {
  console.log('收到任务完成状态切换请求，任务ID:', taskId);
  try {
    const mainWindow = BrowserWindow.getAllWindows()[0];
    if (!mainWindow || mainWindow.isDestroyed()) {
      console.error('主窗口不可用');
      return { success: false, error: '主窗口不可用' };
    }
    
    // 转发任务完成状态切换请求到主窗口
    mainWindow.webContents.send('toggle-task-complete', taskId);
    return { success: true, message: '任务完成状态切换请求已转发' };
  } catch (error) {
    console.error('处理任务完成状态切换请求失败:', error);
    return { success: false, error: error.message };
  }
});

// 监听任务数据请求（保持向后兼容）
ipcMain.handle('update-task-data', (event, { taskId }) => {
  console.log('收到更新任务数据请求:', taskId);
  const mainWindow = BrowserWindow.getFocusedWindow();
  if (mainWindow && !mainWindow.isDestroyed()) {
    // 转发到主窗口的渲染进程
    mainWindow.webContents.send('update-task-data', { taskId });
  }
  return { success: true };
});