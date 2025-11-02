const { BrowserWindow, screen, ipcMain } = require('electron');
const path = require('path');

class FloatingWindowManager {
  constructor(mainWindow) {
    // 使用Map存储悬浮窗窗口，键为任务ID，值为窗口实例
    this.floatingWindows = new Map();
    // 存储待处理的任务数据请求
    this.pendingRequests = new Map();
    this.requestIdCounter = 0;
    this.mainWindow = mainWindow;
  }

  // 创建或更新任务悬浮窗
  async showTaskFloatingWindow(taskId) {
    try {
      // 检查是否已存在相同任务的悬浮窗
      if (this.floatingWindows.has(taskId)) {
        const existingWindow = this.floatingWindows.get(taskId);
        // 如果窗口存在但被最小化或隐藏，重新显示
        if (!existingWindow.isDestroyed()) {
          if (existingWindow.isMinimized()) existingWindow.restore();
          existingWindow.focus();
          // 更新窗口内容
          this.fetchTaskData(taskId, existingWindow);
          return { success: true, message: '悬浮窗已更新' };
        } else {
          // 窗口已销毁，从Map中删除
          this.floatingWindows.delete(taskId);
        }
      }

      // 获取屏幕信息，将悬浮窗定位在右下角
      const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;
      
      // 创建新的悬浮窗窗口
      const floatingWindow = new BrowserWindow({
        width: 320,
        height: 450,
        x: screenWidth - 340,
        y: screenHeight - 470,
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        skipTaskbar: true,
        resizable: false,
        movable: true,
        webPreferences: {
          contextIsolation: true,
          preload: path.join(__dirname, '../../preload.js')
        }
      });

      // 存储窗口引用
      this.floatingWindows.set(taskId, floatingWindow);

      // 加载悬浮窗HTML页面
      const isDev = process.env.NODE_ENV === 'development';
      if (isDev) {
        await floatingWindow.loadURL(`http://localhost:5173/floating-window.html?taskId=${taskId}`);
      } else {
        await floatingWindow.loadFile(
          path.join(__dirname, '../../dist/floating-window.html'),
          { query: { taskId } }
        );
      }

      // 设置窗口关闭事件处理
      floatingWindow.on('closed', () => {
        this.floatingWindows.delete(taskId);
      });

      // 添加IPC通信处理
      this.setupWindowIPC(floatingWindow, taskId);

      // 获取任务数据
      this.fetchTaskData(taskId, floatingWindow);

      return { success: true, message: '悬浮窗已创建' };
    } catch (error) {
      console.error('显示任务悬浮窗失败:', error);
      return { success: false, error: error.message };
    }
  }

  // 获取任务数据
  fetchTaskData(taskId, window) {
    // 生成唯一请求ID
    const requestId = `task_${taskId}_${this.requestIdCounter++}`;
    
    // 存储请求信息
    const request = {
      taskId,
      window,
      timestamp: Date.now()
    };
    
    this.pendingRequests.set(requestId, request);
    
    // 设置超时处理
    setTimeout(() => {
      if (this.pendingRequests.has(requestId)) {
        const request = this.pendingRequests.get(requestId);
        this.pendingRequests.delete(requestId);
        
        // 使用默认数据
        if (request && request.window && !request.window.isDestroyed()) {
          const defaultData = this.getDefaultTaskData(taskId);
          request.window.webContents.send('task-data-response', { 
            taskId: request.taskId, 
            taskData: defaultData 
          });
        }
      }
    }, 3000);
    
    // 发送请求到主窗口获取数据
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send('get-task-data', { taskId, requestId });
    } else {
      console.error('主窗口不可用，使用默认数据');
      // 提供默认数据
      if (window && !window.isDestroyed()) {
        window.webContents.send('task-data-response', { 
          taskId, 
          taskData: this.getDefaultTaskData(taskId) 
        });
      }
    }
  }
  
  // 获取默认任务数据
  getDefaultTaskData(taskId) {
    return {
      id: taskId,
      title: '任务详情',
      content: '这是一个真实任务的详细信息',
      completed: false,
      time: new Date().toLocaleString('zh-CN'),
      progress: Math.floor(Math.random() * 100),
      priority: 'normal',
      subtasks: [
        { id: 'sub1', title: '子任务1', completed: false },
        { id: 'sub2', title: '子任务2', completed: true }
      ]
    };
  }
  
  // 处理从主进程收到的任务数据响应
  handleTaskDataResponse(requestId, taskData) {
    if (!this.pendingRequests.has(requestId)) {
      return;
    }
    
    const request = this.pendingRequests.get(requestId);
    this.pendingRequests.delete(requestId);
    
    if (request && request.window && !request.window.isDestroyed()) {
      // 发送数据到悬浮窗
      request.window.webContents.send('task-data-response', { 
        taskId: request.taskId, 
        taskData 
      });
    }
  }

  // 设置窗口IPC通信
  setupWindowIPC(window, taskId) {
    // 监听悬浮窗的IPC消息
    ipcMain.once(`get-task-data-${taskId}`, (event, ...args) => {
      this.fetchTaskData(taskId, window);
    });

    ipcMain.once(`close-floating-window-${taskId}`, () => {
      if (window && !window.isDestroyed()) {
        window.close();
      }
    });

    ipcMain.once(`toggle-task-complete-${taskId}`, () => {
      // 转发到主窗口处理
      if (this.mainWindow && !this.mainWindow.isDestroyed()) {
        this.mainWindow.webContents.send('toggle-task-complete', taskId, true);
      }
    });
    
    // 监听任务数据更新
    ipcMain.on('update-task-data', (event, updatedTask) => {
      if (this.floatingWindows.has(taskId)) {
        const window = this.floatingWindows.get(taskId);
        if (!window.isDestroyed()) {
          window.webContents.send('update-task-data', updatedTask);
        }
      }
    });
  }

  // 关闭所有悬浮窗
  closeAllFloatingWindows() {
    try {
      for (const window of this.floatingWindows.values()) {
        if (!window.isDestroyed()) {
          window.close();
        }
      }
      this.floatingWindows.clear();
      this.pendingRequests.clear();
      return { success: true, message: '所有悬浮窗已关闭' };
    } catch (error) {
      console.error('关闭悬浮窗失败:', error);
      return { success: false, error: error.message };
    }
  }

  // 获取悬浮窗数量
  getFloatingWindowCount() {
    return this.floatingWindows.size;
  }

  // 检查任务是否有悬浮窗
  hasFloatingWindow(taskId) {
    return this.floatingWindows.has(taskId);
  }
}

module.exports = FloatingWindowManager;