const { app, BrowserWindow, screen, ipcMain } = require('electron');
const path = require('path');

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
      nodeIntegration: false,
      contextIsolation: true,
      devTools: true,
      preload: path.join(__dirname, 'preload.js')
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

  // 加载应用
  const prodPath = path.join(__dirname, 'dist/index.html');
  // 转换为file://协议URL，确保绝对路径资源能正确加载
  const fileUrl = new URL(`file://${prodPath}`);
  
  console.log('📦 直接加载生产版本以确保资源正确加载');
  console.log(`📄 加载文件路径: ${prodPath}`);
  console.log('🌐 file:// URL:', fileUrl.href);
  // 加载生产版本，使用file://协议确保绝对路径资源能正确解析
  mainWindow.loadURL(fileUrl.href);

  // 页面加载完成后的处理
  mainWindow.webContents.on('did-finish-load', () => {
    console.log('📄 页面加载完成');
    console.log(`🔍 页面标题: ${mainWindow.webContents.getTitle()}`);
    console.log(`🔍 页面URL: ${mainWindow.webContents.getURL()}`);
    
    // 延迟显示开发者工具
    setTimeout(() => {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
      console.log('🔧 开发者工具已打开');
    }, 2000);
  });

  // 错误处理
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('❌ 页面加载失败:', errorCode, errorDescription);
    mainWindow.webContents.openDevTools();
  });
  
  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
      console.log(`📄 页面控制台 [${level}]: ${message}`);
    })
    
    // 悬浮窗管理器已经在setupIPC()中注册了所有必要的IPC处理器
    // 这里保留任务状态相关的处理器
    ipcMain.handle('toggle-task-complete', (event, taskId) => {
      console.log('📋 切换任务完成状态请求:', taskId);
      return { success: true, taskId };
    });
    
    ipcMain.handle('update-task-title', (event, taskId, title) => {
      console.log('📋 更新任务标题请求:', { taskId, title });
      return { success: true, taskId };
    });
    
    // 移除悬浮窗相关功能
    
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