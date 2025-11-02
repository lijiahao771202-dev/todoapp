const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  console.log('🚀 创建Electron窗口...');
  
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      devTools: true
    },
    titleBarStyle: 'hiddenInset',
    show: true, // 立即显示窗口
    center: true // 窗口居中
  });

  console.log('📍 窗口对象创建成功');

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
    
    mainWindow.once('ready-to-show', () => {
      console.log('🎨 窗口准备显示');
      mainWindow.show();
      mainWindow.focus();
      
      // 打开开发者工具
      setTimeout(() => {
        mainWindow.webContents.openDevTools();
        console.log('🔧 开发者工具已打开');
      }, 1000);
    });
    
    mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
      console.error('❌ 页面加载失败:', errorCode, errorDescription);
      mainWindow.webContents.openDevTools();
    });
    
    mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
      console.log(`📄 页面控制台 [${level}]: ${message}`);
    });
  });

  req.on('error', (err) => {
    console.log('📦 开发服务器不可用，加载生产版本:', err.message);
    mainWindow.loadFile(prodPath);
    
    mainWindow.once('ready-to-show', () => {
      console.log('🎨 窗口准备显示（生产版本）');
      mainWindow.show();
      mainWindow.focus();
      
      // 打开开发者工具
      setTimeout(() => {
        mainWindow.webContents.openDevTools();
        console.log('🔧 开发者工具已打开');
      }, 1000);
    });
    
    mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
      console.error('❌ 页面加载失败:', errorCode, errorDescription);
      mainWindow.webContents.openDevTools();
    });
    
    mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
      console.log(`📄 页面控制台 [${level}]: ${message}`);
    });
  });

  req.on('timeout', () => {
    console.log('⏰ 连接超时，加载生产版本');
    req.destroy();
    mainWindow.loadFile(prodPath);
    
    mainWindow.once('ready-to-show', () => {
      console.log('🎨 窗口准备显示（超时）');
      mainWindow.show();
      mainWindow.focus();
      
      // 打开开发者工具
      setTimeout(() => {
        mainWindow.webContents.openDevTools();
        console.log('🔧 开发者工具已打开');
      }, 1000);
    });
    
    mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
      console.error('❌ 页面加载失败:', errorCode, errorDescription);
      mainWindow.webContents.openDevTools();
    });
    
    mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
      console.log(`📄 页面控制台 [${level}]: ${message}`);
    });
  });

  req.setTimeout(3000);
  req.end();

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