const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    },
    titleBarStyle: 'hiddenInset',
    show: false
  });

  // 尝试加载本地开发服务器，如果失败则加载打包文件
  const devUrl = 'http://localhost:5173';
  const prodPath = path.join(__dirname, 'dist/index.html');
  
  // 检查开发服务器是否可用
  const http = require('http');
  const url = require('url');
  
  const devUrlParsed = url.parse(devUrl);
  const options = {
    hostname: devUrlParsed.hostname,
    port: devUrlParsed.port,
    path: devUrlParsed.path,
    method: 'HEAD',
    timeout: 2000
  };

  const req = http.request(options, (res) => {
    if (res.statusCode === 200) {
      console.log('✅ 开发服务器可用，加载开发版本');
      mainWindow.loadURL(devUrl);
    } else {
      console.log('📦 加载生产版本');
      mainWindow.loadFile(prodPath);
    }
    
    mainWindow.once('ready-to-show', () => {
      mainWindow.show();
    });
  });

  req.on('error', () => {
    console.log('📦 开发服务器不可用，加载生产版本');
    mainWindow.loadFile(prodPath);
    
    mainWindow.once('ready-to-show', () => {
      mainWindow.show();
    });
  });

  req.on('timeout', () => {
    console.log('⏰ 连接超时，加载生产版本');
    req.destroy();
    mainWindow.loadFile(prodPath);
    
    mainWindow.once('ready-to-show', () => {
      mainWindow.show();
    });
  });

  req.setTimeout(2000);
  req.end();

  return mainWindow;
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