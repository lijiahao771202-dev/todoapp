const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  console.log('🚀 创建Electron窗口...');
  
  // 获取屏幕尺寸
  const { screen } = require('electron');
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;
  
  console.log(`📱 屏幕尺寸: ${width}x${height}`);
  
  const mainWindow = new BrowserWindow({
    width: Math.min(1200, width - 100),
    height: Math.min(800, height - 100),
    x: Math.floor((width - 1200) / 2),
    y: Math.floor((height - 800) / 2),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      devTools: true
    },
    titleBarStyle: 'default',
    show: true,
    center: true,
    title: 'TodoApp',
    minimizable: true,
    maximizable: true,
    closable: true,
    alwaysOnTop: false,
    skipTaskbar: false
  });

  console.log('📍 窗口对象创建成功');
  console.log(`🪟 窗口位置: x=${mainWindow.getPosition()[0]}, y=${mainWindow.getPosition()[1]}`);
  console.log(`🪟 窗口大小: ${mainWindow.getSize()[0]}x${mainWindow.getSize()[1]}`);

  // 强制窗口显示在最前面
  mainWindow.once('ready-to-show', () => {
    console.log('🎨 窗口准备显示');
    mainWindow.show();
    mainWindow.focus();
    mainWindow.moveTop();
    
    // 确保窗口在可见区域
    const [x, y] = mainWindow.getPosition();
    if (x < 0 || y < 0 || x > width || y > height) {
      console.log('🔄 窗口位置超出屏幕，重新居中');
      mainWindow.center();
    }
    
    console.log('✅ 窗口已显示并聚焦');
    
    // 打开开发者工具
    setTimeout(() => {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
      console.log('🔧 开发者工具已打开');
    }, 1000);
  });

  // 尝试加载本地开发服务器，如果失败则加载打包文件
  const devUrl = 'http://localhost:5173';
  const prodPath = path.join(__dirname, 'dist/index.html');
  
  console.log('🌐 开始检测开发服务器...');
  
  // 检查开发服务器是否可用
  const http = require('http');
  const url = require('url');
  
  const devUrlParsed = url.parse(devUrl);
  const options = {
    hostname: devUrlParsed.hostname,
    port: devUrlParsed.port,
    path: devUrlParsed.path,
    method: 'HEAD',
    timeout: 3000
  };

  const req = http.request(options, (res) => {
    console.log(`📝 开发服务器响应状态: ${res.statusCode}`);
    
    if (res.statusCode === 200) {
      console.log('✅ 开发服务器可用，加载开发版本');
      mainWindow.loadURL(devUrl);
    } else {
      console.log('📦 加载生产版本');
      mainWindow.loadFile(prodPath);
    }
  });

  req.on('error', (err) => {
    console.log('📦 开发服务器不可用，加载生产版本:', err.message);
    mainWindow.loadFile(prodPath);
  });

  req.on('timeout', () => {
    console.log('⏰ 连接超时，加载生产版本');
    req.destroy();
    mainWindow.loadFile(prodPath);
  });

  req.setTimeout(3000);
  req.end();

  // 错误处理
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('❌ 页面加载失败:', errorCode, errorDescription);
    mainWindow.webContents.openDevTools();
  });
  
  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`📄 页面控制台 [${level}]: ${message}`);
  });

  // 窗口事件
  mainWindow.on('show', () => {
    console.log('👀 窗口已显示');
  });
  
  mainWindow.on('focus', () => {
    console.log('🎯 窗口已聚焦');
  });
  
  mainWindow.on('minimize', () => {
    console.log('⬇️  窗口已最小化');
  });
  
  mainWindow.on('restore', () => {
    console.log('⬆️  窗口已恢复');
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