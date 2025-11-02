const { app, BrowserWindow } = require('electron');

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      webSecurity: false
    },
    show: true,
    title: 'TodoApp Debug'
  });

  // 直接加载开发服务器
  win.loadURL('http://localhost:5173');
  
  // 打开开发者工具
  win.webContents.openDevTools();
  
  // 监听控制台输出
  win.webContents.on('console-message', (event, level, message) => {
    console.log(`[Console ${level}]: ${message}`);
  });
  
  // 监听页面加载错误
  win.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('页面加载失败:', errorCode, errorDescription);
  });
  
  console.log('Electron窗口已创建，正在加载开发服务器...');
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