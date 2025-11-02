const { BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

class FloatingWindowManager {
  constructor() {
    // 初始化属性以确保一致性
    this.floatingWindows = {}; // 存储所有打开的悬浮窗
    this.pendingRequests = new Map(); // 使用Map存储请求
    this.requestIdCounter = 0;
    this.mainWindow = null;
    this.taskDataCache = new Map(); // 添加任务数据缓存
  }

  // 初始化悬浮窗管理器
  init(mainWindow) {
    this.mainWindow = mainWindow;
    console.log('FloatingWindowManager: 悬浮窗管理器初始化成功，主窗口已设置');
    
    // 初始化IPC通信监听
    this.setupIpcCommunication();
  }

  // 设置IPC通信
  setupIpcCommunication() {
    // 初始化悬浮窗和请求存储
    if (!this.floatingWindows) {
      this.floatingWindows = {};
    }
    if (!this.pendingRequests) {
      this.pendingRequests = new Map();
    }
    
    // 监听悬浮窗关闭事件（多种格式）
    ipcMain.on('floating-window-closed', (event, taskId) => {
      console.log('FloatingWindowManager: 收到悬浮窗关闭事件', { taskId });
      this.handleWindowClose(taskId);
    });
    
    // 监听notifyWindowClosed事件（新的API名称）
    ipcMain.on('notify-window-closed', (event, taskId) => {
      console.log('FloatingWindowManager: 收到通知窗口关闭事件', { taskId });
      this.handleWindowClose(taskId);
    });
    
    // 监听任务数据响应事件
    ipcMain.on('task-data-response', (event, { requestId, taskData }) => {
      console.log('FloatingWindowManager: 收到任务数据响应', { requestId });
      this.handleTaskDataResponse(requestId, taskData);
    });
    
    // 监听全局任务数据请求
    ipcMain.on('get-task-data', (event, data) => {
      console.log('FloatingWindowManager: 收到全局任务数据请求', data);
      
      // 处理不同格式的数据
      let taskId, requestId;
      
      if (typeof data === 'string') {
        // 如果接收的是字符串（旧格式）
        taskId = data;
        requestId = null;
      } else if (typeof data === 'object' && data !== null) {
        // 如果接收的是对象（新格式）
        taskId = data.taskId || data;
        requestId = data.requestId || null;
      } else {
        // 其他情况，直接返回
        console.error('FloatingWindowManager: 无效的任务数据请求格式');
        return;
      }
      
      console.log('FloatingWindowManager: 解析后的任务数据请求', { taskId, requestId });
      this.fetchTaskData(taskId, this.floatingWindows[taskId], requestId);
    });
  }



  // 显示任务悬浮窗
  showTaskFloatingWindow(taskId) {
    console.log('FloatingWindowManager: 开始显示任务悬浮窗流程，原始任务ID:', taskId);
    
    // 验证任务ID
    if (!taskId) {
      console.error('FloatingWindowManager: 无效的任务ID');
      return { success: false, error: '无效的任务ID' };
    }
    
    // 转换并验证任务ID
    const stringTaskId = String(taskId);
    if (!this.isValidTaskId(stringTaskId)) {
      console.error('FloatingWindowManager: 无效的任务ID:', stringTaskId);
      return { success: false, error: '无效的任务ID' };
    }
    
    // 确保主窗口已设置
    if (!this.mainWindow || this.mainWindow.isDestroyed()) {
      console.error('FloatingWindowManager: 主窗口未设置或已销毁');
      return { success: false, error: '主窗口不可用' };
    }

    try {
      // 检查是否已存在同一任务的悬浮窗
      if (this.floatingWindows[stringTaskId]) {
        const existingWindow = this.floatingWindows[stringTaskId];
        
        try {
          // 安全检查：确保窗口对象存在且未被销毁
          if (!existingWindow || existingWindow.isDestroyed()) {
            console.log('FloatingWindowManager: 移除无效的窗口引用，任务ID:', stringTaskId);
            this.handleWindowClose(stringTaskId);
          } else {
            console.log('FloatingWindowManager: 任务悬浮窗已存在，聚焦到现有窗口:', stringTaskId);
            try {
              // 尝试聚焦窗口
              existingWindow.focus();
              
              // 刷新任务数据
              this.refreshTaskWindow(stringTaskId);
              
              return { success: true, message: '悬浮窗已存在并聚焦' };
            } catch (focusError) {
              console.error('FloatingWindowManager: 聚焦窗口失败，将创建新窗口:', focusError);
              // 如果聚焦失败，清理窗口引用
              this.handleWindowClose(stringTaskId);
            }
          }
        } catch (windowCheckError) {
          console.error('FloatingWindowManager: 检查窗口状态时发生错误:', windowCheckError);
          // 出错时安全地清理窗口引用
          this.handleWindowClose(stringTaskId);
        }
      }

      // 创建新的悬浮窗
      const result = this.createNewFloatingWindow(stringTaskId);
      return result;
    } catch (error) {
      console.error('FloatingWindowManager: 显示任务悬浮窗失败:', error);
      // 确保错误情况下清理任何部分创建的资源
      if (this.floatingWindows[stringTaskId]) {
        this.handleWindowClose(stringTaskId);
      }
      return { success: false, error: error.message };
    }
  }
  
  // 创建新的悬浮窗
  createNewFloatingWindow(taskId) {
    console.log('FloatingWindowManager: 创建新的任务悬浮窗:', taskId);
    
    try {
      // 创建窗口实例
      const window = new BrowserWindow({
        width: 320,
        height: 180,
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        webPreferences: {
          nodeIntegration: true,
          contextIsolation: false,
          preload: path.join(__dirname, 'preload.js'),
          // 增加性能优化
          backgroundThrottling: false,
          // 增加渲染器进程内存限制
          partition: `persist:task-window-${taskId}`
        }
      });

      // 注册拖动事件处理
      window.webContents.on('ipc-message', (event, channel, ...args) => {
        if (channel === 'start-drag-window') {
          try {
            window.startDragging();
          } catch (dragError) {
            console.error('FloatingWindowManager: 窗口拖动失败:', dragError);
          }
        }
      });

      // 构建悬浮窗URL
      let floatingWindowUrl;
      if (process.env.NODE_ENV === 'development' || !fs.existsSync(path.join(__dirname, 'dist', 'floating-window.html'))) {
        // 开发模式或dist目录中不存在floating-window.html时，使用public目录中的文件
        floatingWindowUrl = `file://${path.join(__dirname, 'public', 'floating-window.html')}?taskId=${taskId}`;
        console.log(`FloatingWindowManager: 开发模式下加载悬浮窗: ${floatingWindowUrl}`);
        window.loadURL(floatingWindowUrl);
      } else {
        // 生产模式：使用本地文件路径
        floatingWindowUrl = path.join(__dirname, 'dist', 'floating-window.html');
        console.log(`FloatingWindowManager: 生产模式下加载悬浮窗: ${floatingWindowUrl}`);
        window.loadFile(
          floatingWindowUrl,
          { query: { taskId: taskId } }
        );
      }

      // 监听页面加载完成事件
      window.webContents.once('did-finish-load', () => {
        console.log('FloatingWindowManager: 悬浮窗页面加载完成，任务ID:', taskId);
      });
      
      // 监听页面加载失败事件
      window.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
        console.error('FloatingWindowManager: 悬浮窗页面加载失败:', errorCode, errorDescription, '任务ID:', taskId);
      });

      // 保存窗口引用
      this.floatingWindows[taskId] = window;
      console.log('FloatingWindowManager: 悬浮窗保存到管理列表，当前活跃窗口数:', this.getActiveWindowsCount());

      // 设置窗口IPC通信
      this.setupWindowIPC(window, taskId);
    
      // 直接向悬浮窗发送任务ID，便于调试
      setTimeout(() => {
        if (window && !window.isDestroyed()) {
          window.webContents.send('task-id-confirmation', {
            taskId: taskId,
            message: '悬浮窗创建成功，准备接收任务数据'
          });
        }
      }, 100);

      // 监听窗口关闭事件
      window.on('closed', () => {
        console.log('FloatingWindowManager: 悬浮窗已关闭，任务ID:', taskId);
        this.handleWindowClose(taskId);
      });
      
      // 监听窗口崩溃事件
      window.webContents.on('crashed', (event, killed) => {
        console.error(`FloatingWindowManager: 悬浮窗崩溃 (killed: ${killed})，任务ID:`, taskId);
        // 尝试恢复窗口
        this.handleWindowClose(taskId);
      });

      // 获取任务数据
      this.fetchTaskData(taskId, window);
      
      return { success: true, message: '悬浮窗已创建' };
    } catch (error) {
      console.error('FloatingWindowManager: 创建新悬浮窗失败:', error);
      // 确保错误情况下清理任何部分创建的资源
      if (this.floatingWindows[taskId]) {
        this.handleWindowClose(taskId);
      }
      return { success: false, error: error.message };
    }
  }

  // 获取任务数据
  fetchTaskData(taskId, window, customRequestId = null) {
    console.log('FloatingWindowManager: 请求任务数据，任务ID:', taskId);
    
    // 验证参数
    if (!window || window.isDestroyed()) {
      console.error('FloatingWindowManager: 无效的窗口对象，无法获取任务数据');
      return;
    }
    
    // 确保taskId是字符串类型
    const stringTaskId = String(taskId);
    
    // 检查缓存中是否有任务数据
    if (this.taskDataCache.has(stringTaskId)) {
      const cachedData = this.taskDataCache.get(stringTaskId);
      console.log('FloatingWindowManager: 从缓存获取任务数据，任务ID:', stringTaskId);
      
      // 直接发送缓存数据到悬浮窗
      try {
        window.webContents.send('task-data-response', {
          requestId: customRequestId || `floating-window-${stringTaskId}`,
          taskId: stringTaskId,
          taskData: cachedData
        });
        console.log('FloatingWindowManager: 已发送缓存数据到窗口');
      } catch (error) {
        console.error('FloatingWindowManager: 发送缓存数据到窗口失败:', error);
      }
      return;
    }
    
    if (!this.mainWindow || this.mainWindow.isDestroyed()) {
      console.error('FloatingWindowManager: 主窗口不可用，无法获取任务数据');
      
      // 向悬浮窗发送错误
      try {
        window.webContents.send('task-data-error', {
          requestId: customRequestId || `floating-window-${stringTaskId}`,
          error: '主窗口不可用'
        });
      } catch (error) {
        console.error('FloatingWindowManager: 发送错误到窗口失败:', error);
      }
      return;
    }
    
    // 使用请求ID格式
    const requestId = customRequestId || `floating-window-${stringTaskId}-${this.requestIdCounter++}`;
    
    // 设置请求超时处理（延长至15秒）
    const timeoutId = setTimeout(() => {
      console.log('FloatingWindowManager: 任务数据请求超时，请求ID:', requestId);
      
      // 清理请求
      if (this.pendingRequests && this.pendingRequests.has(requestId)) {
        this.pendingRequests.delete(requestId);
      }
      
      // 向悬浮窗发送超时错误
      try {
        if (window && !window.isDestroyed()) {
          window.webContents.send('task-data-error', {
            requestId,
            error: '任务数据请求超时，请检查网络连接或重试'
          });
        }
      } catch (error) {
        console.error('FloatingWindowManager: 发送超时错误到窗口失败:', error);
      }
    }, 15000); // 延长超时时间至15秒以提高稳定性
    
    // 立即发送缓存数据（如果可用）以提高响应速度
    if (this.taskDataCache.has(stringTaskId)) {
      const cachedData = this.taskDataCache.get(stringTaskId);
      console.log('FloatingWindowManager: 立即发送缓存数据到悬浮窗，任务ID:', stringTaskId);
      
      try {
        if (window && !window.isDestroyed()) {
          window.webContents.send('task-data-response', {
            requestId,
            taskId: stringTaskId,
            taskData: cachedData,
            fromCache: true
          });
          console.log('FloatingWindowManager: 缓存数据已发送到悬浮窗');
          
          // 清理超时定时器，因为我们已经发送了数据
          clearTimeout(timeoutId);
          if (this.pendingRequests && this.pendingRequests.has(requestId)) {
            this.pendingRequests.delete(requestId);
          }
          return; // 提前返回，不再发送后续请求
        }
      } catch (error) {
        console.error('FloatingWindowManager: 发送缓存数据到窗口失败:', error);
      }
    }
    
    // 存储请求信息
    this.pendingRequests.set(requestId, {
      taskId: stringTaskId,
      window,
      timeoutId,
      timestamp: Date.now()
    });
    
    // 发送请求函数，避免代码重复
    const sendRequest = (methodName, eventName, requestData, isFinalAttempt = false) => {
      try {
        console.log(`FloatingWindowManager: ${methodName} - 尝试发送任务数据请求`);
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
          this.mainWindow.webContents.send(eventName, requestData);
          console.log(`FloatingWindowManager: ${methodName} - 成功发送任务数据请求`);
          return true;
        } else {
          console.warn(`FloatingWindowManager: ${methodName} - 主窗口不可用`);
        }
      } catch (error) {
        console.error(`FloatingWindowManager: ${methodName} - 发送任务数据请求失败:`, error);
      }
      
      // 如果是最终尝试且失败，发送错误响应
      if (isFinalAttempt) {
        try {
          if (window && !window.isDestroyed()) {
            window.webContents.send('task-data-error', {
              requestId,
              error: '无法发送任务数据请求',
              requestFailed: true
            });
          }
        } catch (sendError) {
          console.error('FloatingWindowManager: 发送请求失败错误到窗口失败:', sendError);
        }
        
        // 清理请求资源
        if (this.pendingRequests && this.pendingRequests.has(requestId)) {
          this.pendingRequests.delete(requestId);
        }
        clearTimeout(timeoutId);
      }
      
      return false;
    };
    
    // 方式1: 标准的IPC通信
    const standardRequestData = {
      taskId: stringTaskId,
      requestId,
      source: 'floating-window-manager'
    };
    
    if (!sendRequest('方式1', 'get-task-data', standardRequestData)) {
      // 方式2: 直接发送任务ID作为字符串
      if (!sendRequest('方式2', 'get-task-data', stringTaskId)) {
        // 方式3: 使用特定任务ID的请求事件
        sendRequest('方式3', `get-task-data-${stringTaskId}`, standardRequestData, true);
      }
    }
    
    // 备用请求方式: 在1秒后再次尝试发送请求
    setTimeout(() => {
      if (this.pendingRequests && this.pendingRequests.has(requestId)) {
        console.log('FloatingWindowManager: 发送备用任务数据请求，任务ID:', stringTaskId);
        sendRequest('备用方式', 'get-task-data', {
          taskId: stringTaskId,
          requestId,
          source: 'floating-window-manager',
          isRetry: true
        });
      }
    }, 1000);
    
    // 3秒后再次检查请求状态，如果仍然挂起，发送提醒
    setTimeout(() => {
      if (this.pendingRequests && this.pendingRequests.has(requestId)) {
        console.log('FloatingWindowManager: 请求仍在等待中，发送提醒请求，任务ID:', stringTaskId);
        sendRequest('提醒方式', 'get-task-data', {
          taskId: stringTaskId,
          requestId,
          source: 'floating-window-manager',
          isReminder: true
        });
      }
    }, 3000);
  }
  
  // 处理从主进程收到的任务数据响应
  handleTaskDataResponse(requestId, taskData) {
    console.log('FloatingWindowManager: 处理任务数据响应，请求ID:', requestId, '任务数据可用:', !!taskData);
    
    // 修复参数解析：如果requestId是对象且包含requestId字段，提取实际的请求ID
    if (requestId && typeof requestId === 'object' && requestId.requestId) {
      taskData = requestId; // 第二个参数实际上是完整的响应对象
      requestId = requestId.requestId; // 提取真正的请求ID
    }
    
    // 初始化变量
    let matchedRequest = null;
    let stringTaskId = null;
    let requestIdToDelete = null;
    
    // 确保requestId是有效的
    if (!requestId) {
      console.error('FloatingWindowManager: 无效的请求ID');
      return;
    }
    
    // 方法1: 通过requestId直接匹配（完全匹配）
    if (this.pendingRequests) {
      const directMatch = this.pendingRequests.get(requestId);
      if (directMatch) {
        matchedRequest = directMatch;
        stringTaskId = matchedRequest.taskId;
        requestIdToDelete = requestId;
        console.log('FloatingWindowManager: 通过requestId完全匹配到请求:', requestId);
      }
    }
    
    // 方法2: 如果直接匹配失败，尝试通过任务ID匹配
    if (!matchedRequest) {
      // 从taskData中获取任务ID
      const taskIdFromData = taskData?.id ? String(taskData.id) : null;
      
      if (taskIdFromData && this.pendingRequests) {
        // 查找等待该任务ID的请求
        for (const [reqId, req] of this.pendingRequests.entries()) {
          if (String(req.taskId) === taskIdFromData) {
            matchedRequest = req;
            stringTaskId = req.taskId;
            requestIdToDelete = reqId;
            console.log('FloatingWindowManager: 通过taskData.id匹配到请求:', taskIdFromData);
            break;
          }
        }
      }
      
      // 如果还是找不到，检查是否有对应的悬浮窗
      if (!matchedRequest && taskIdFromData && this.floatingWindows && this.floatingWindows[taskIdFromData]) {
        console.log('FloatingWindowManager: 通过悬浮窗匹配到任务:', taskIdFromData);
        matchedRequest = {
          taskId: taskIdFromData,
          window: this.floatingWindows[taskIdFromData],
          timeoutId: null
        };
        stringTaskId = taskIdFromData;
      }
    }
    
    // 方法3: 如果仍然没有匹配到请求，尝试从requestId中提取任务ID
    if (!matchedRequest) {
      // 尝试从requestId中提取任务ID（格式如：req_1762071680917_...）
      const taskIdMatch = String(requestId).match(/_(\d+)_/);
      if (taskIdMatch) {
        const extractedTaskId = taskIdMatch[1];
        if (this.floatingWindows && this.floatingWindows[extractedTaskId]) {
          console.log('FloatingWindowManager: 从requestId提取任务ID并匹配到悬浮窗:', extractedTaskId);
          matchedRequest = {
            taskId: extractedTaskId,
            window: this.floatingWindows[extractedTaskId],
            timeoutId: null
          };
          stringTaskId = extractedTaskId;
        }
      }
    }
    
    // 如果还是找不到匹配，记录警告并返回
    if (!matchedRequest) {
      console.warn('FloatingWindowManager: 未找到对应的请求和悬浮窗，请求ID:', requestId, '可用请求:', Array.from(this.pendingRequests?.keys() || []), '可用窗口:', Object.keys(this.floatingWindows || {}));
      return;
    }
    
    // 处理匹配的请求
    try {
      // 安全处理请求对象
      const targetWindow = matchedRequest.window;
      const finalTaskId = matchedRequest.taskId;
      
      // 清理超时定时器
      if (matchedRequest.timeoutId) {
        try {
          clearTimeout(matchedRequest.timeoutId);
        } catch (timeoutError) {
          console.error('FloatingWindowManager: 清理超时定时器失败:', timeoutError);
        }
        matchedRequest.timeoutId = null;
      }
      
      // 标准化任务数据
      const normalizedTaskData = this.normalizeTaskData(taskData, finalTaskId);
      
      // 确保窗口有效
      if (targetWindow && !targetWindow.isDestroyed()) {
        // 发送任务数据到窗口 - 支持多种事件类型
        try {
          // 方式1: 使用标准的task-data-response事件
          targetWindow.webContents.send('task-data-response', {
            requestId,
            taskId: finalTaskId,
            taskData: normalizedTaskData,
            timestamp: Date.now()
          });
          console.log('FloatingWindowManager: 已发送任务数据响应到窗口');
        } catch (sendError) {
          console.error('FloatingWindowManager: 发送任务数据响应失败，尝试备用方式:', sendError);
          
          // 方式2: 使用特定任务ID的事件
          try {
            targetWindow.webContents.send(`task-data-response-${finalTaskId}`, normalizedTaskData);
            console.log('FloatingWindowManager: 已通过备用方式发送任务数据');
          } catch (altSendError) {
            console.error('FloatingWindowManager: 备用发送方式也失败:', altSendError);
          }
        }
        
        // 缓存任务数据
        if (finalTaskId && normalizedTaskData && this.taskDataCache) {
          this.taskDataCache.set(finalTaskId, normalizedTaskData);
          console.log('FloatingWindowManager: 已缓存任务数据，任务ID:', finalTaskId);
        }
        
        console.log('FloatingWindowManager: 成功处理任务数据响应，任务ID:', finalTaskId);
      } else {
        console.warn('FloatingWindowManager: 悬浮窗已关闭，无法发送任务数据，任务ID:', finalTaskId);
      }
      
      // 清理请求
      if (requestIdToDelete && this.pendingRequests) {
        try {
          this.pendingRequests.delete(requestIdToDelete);
          console.log('FloatingWindowManager: 已清理请求:', requestIdToDelete);
        } catch (deleteError) {
          console.error('FloatingWindowManager: 清理请求失败:', deleteError);
        }
      }
    } catch (error) {
      console.error('FloatingWindowManager: 处理任务数据响应时发生严重错误:', error);
      
      // 即使发生错误，也要尝试清理请求
      if (requestIdToDelete && this.pendingRequests) {
        try {
          this.pendingRequests.delete(requestIdToDelete);
        } catch (cleanupError) {
          console.error('FloatingWindowManager: 错误后清理请求失败:', cleanupError);
        }
      }
    }
  }
  
  // 标准化任务数据
  normalizeTaskData(taskData, taskId) {
    if (!taskData || typeof taskData !== 'object') {
      // 提供默认任务数据
      return {
        id: taskId,
        title: '任务详情',
        completed: false,
        timestamp: Date.now(),
        description: '暂无描述',
        priority: 'normal'
      };
    }
    
    // 确保所有必要字段都存在
    return {
      id: taskData.id || taskId,
      title: taskData.title || '未命名任务',
      completed: taskData.completed || false,
      timestamp: taskData.timestamp || Date.now(),
      description: taskData.description || '',
      priority: taskData.priority || 'normal',
      ...taskData // 保留其他字段
    };
  }

  // 处理悬浮窗的任务数据请求
  requestTaskData(taskId, webContents) {
    console.log('FloatingWindowManager: 收到悬浮窗任务数据请求，任务ID:', taskId);
    
    try {
      // 验证任务ID
      const stringTaskId = String(taskId);
      if (!this.isValidTaskId(stringTaskId)) {
        console.error('FloatingWindowManager: 无效的任务ID:', stringTaskId);
        webContents.send('task-data-error', { error: '无效的任务ID' });
        return;
      }
      
      // 检查是否有缓存的任务数据
      if (this.taskDataCache.has(stringTaskId)) {
        const cachedData = this.taskDataCache.get(stringTaskId);
        console.log('FloatingWindowManager: 使用缓存的任务数据:', stringTaskId);
        
        const normalizedData = this.normalizeTaskData(cachedData, stringTaskId);
        webContents.send('task-data-response', { 
          success: true, 
          taskData: normalizedData 
        });
        return;
      }
      
      // 如果没有缓存，向主窗口请求任务数据
      if (this.mainWindow && !this.mainWindow.isDestroyed()) {
        console.log('FloatingWindowManager: 向主窗口请求任务数据:', stringTaskId);
        
        // 生成请求ID
        const requestId = `floating-window-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        // 存储请求信息
        this.pendingRequests.set(requestId, {
          taskId: stringTaskId,
          window: webContents,
          timestamp: Date.now(),
          timeoutId: setTimeout(() => {
            console.warn('FloatingWindowManager: 任务数据请求超时:', requestId);
            this.pendingRequests.delete(requestId);
            webContents.send('task-data-error', { error: '获取任务数据超时' });
          }, 10000) // 10秒超时
        });
        
        // 向主窗口发送请求
        this.mainWindow.webContents.send('request-task-data', {
          requestId: requestId,
          taskId: stringTaskId
        });
        
        console.log('FloatingWindowManager: 已发送任务数据请求到主窗口，请求ID:', requestId);
      } else {
        console.error('FloatingWindowManager: 主窗口不可用');
        webContents.send('task-data-error', { error: '主窗口不可用' });
      }
    } catch (error) {
      console.error('FloatingWindowManager: 处理任务数据请求失败:', error);
      webContents.send('task-data-error', { error: '处理任务数据请求失败' });
    }
  }

  // 设置窗口IPC通信
  setupWindowIPC(window, taskId) {
    const stringTaskId = String(taskId);
    
    // 使用ipcMain注册事件监听器
    ipcMain.once(`get-task-data-${stringTaskId}`, (event, ...args) => {
      console.log(`FloatingWindowManager: 收到悬浮窗任务数据请求，任务ID: ${stringTaskId}`);
      this.fetchTaskData(stringTaskId, window);
    });

    ipcMain.once(`close-floating-window-${stringTaskId}`, () => {
      console.log(`FloatingWindowManager: 收到关闭悬浮窗请求，任务ID: ${stringTaskId}`);
      if (window && !window.isDestroyed()) {
        window.close();
      }
    });

    ipcMain.once(`toggle-task-complete-${stringTaskId}`, () => {
      console.log(`FloatingWindowManager: 收到任务完成状态切换请求，任务ID: ${stringTaskId}`);
      // 转发到主窗口处理
      if (this.mainWindow && !this.mainWindow.isDestroyed()) {
        this.mainWindow.webContents.send('toggle-task-complete', stringTaskId, true);
      }
    });
    
    // 监听任务数据更新
    ipcMain.on('update-task-data', (event, updatedTask) => {
      if (updatedTask && String(updatedTask.id) === stringTaskId && this.floatingWindows[stringTaskId]) {
        const window = this.floatingWindows[stringTaskId];
        if (!window.isDestroyed()) {
          window.webContents.send('update-task-data', updatedTask);
          // 更新缓存
          if (this.taskDataCache.has(stringTaskId)) {
            const currentData = this.taskDataCache.get(stringTaskId);
            this.taskDataCache.set(stringTaskId, { ...currentData, ...updatedTask });
          }
        }
      }
    });
    
    // 监听悬浮窗关闭事件
    ipcMain.once(`notify-window-closed-${stringTaskId}`, (event) => {
      console.log(`FloatingWindowManager: 收到特定任务ID关闭通知，任务ID: ${stringTaskId}`);
      this.handleWindowClose(stringTaskId);
    });
    
    // 监听任务数据重试请求
    ipcMain.once(`retry-task-data-${stringTaskId}`, () => {
      console.log(`FloatingWindowManager: 收到任务数据重试请求，任务ID: ${stringTaskId}`);
      this.fetchTaskData(stringTaskId, window);
    });
  }
  
  // 处理窗口关闭
  handleWindowClose(taskId) {
    console.log('FloatingWindowManager: 悬浮窗关闭，开始清理资源，任务ID:', taskId);
    const stringTaskId = String(taskId);
    
    try {
      // 清理相关的请求和定时器
      this.cleanupTaskResources(stringTaskId);
      
      // 移除窗口引用
      if (this.floatingWindows[stringTaskId]) {
        delete this.floatingWindows[stringTaskId];
        console.log('FloatingWindowManager: 窗口引用已从管理列表中移除，任务ID:', stringTaskId);
      }
      
      // 通知主窗口
      try {
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
          this.mainWindow.webContents.send('floating-window-closed', { taskId });
        }
      } catch (error) {
        console.error('FloatingWindowManager: 通知主窗口悬浮窗关闭失败:', error);
      }
      
      console.log('FloatingWindowManager: 悬浮窗关闭处理完成，任务ID:', stringTaskId);
    } catch (error) {
      console.error('FloatingWindowManager: 处理窗口关闭时出错:', error);
    }
  }

  // 清理任务相关资源
  cleanupTaskResources(taskId) {
    const stringTaskId = String(taskId);
    console.log('FloatingWindowManager: 清理任务资源，任务ID:', stringTaskId);
    
    try {
      // 清理匹配的请求 - 支持多种匹配方式
      if (this.pendingRequests && this.pendingRequests.size > 0) {
        // 记录要删除的请求ID，避免在forEach中修改Map
        const requestsToDelete = [];
        
        this.pendingRequests.forEach((request, requestId) => {
          // 三种匹配方式：
          // 1. 请求ID完全匹配任务ID
          // 2. 请求ID中包含任务ID作为子字符串
          // 3. 请求对象中明确指定了taskId属性且匹配
          const isMatch = requestId === stringTaskId || 
                          requestId.includes(stringTaskId) ||
                          (request && String(request.taskId) === stringTaskId);
          
          if (isMatch) {
            requestsToDelete.push(requestId);
          }
        });
        
        // 执行删除操作
        requestsToDelete.forEach(requestId => {
          const request = this.pendingRequests.get(requestId);
          if (request && request.timeoutId) {
            try {
              clearTimeout(request.timeoutId);
              console.log('FloatingWindowManager: 已清除请求定时器:', requestId);
            } catch (timeoutError) {
              console.error('FloatingWindowManager: 清除定时器时出错:', timeoutError);
            }
          }
          this.pendingRequests.delete(requestId);
          console.log('FloatingWindowManager: 已清理请求:', requestId);
        });
        
        console.log(`FloatingWindowManager: 已清理${requestsToDelete.length}个请求`);
      }
      
      // 从窗口列表中移除任务（额外的安全检查）
      if (this.floatingWindows && this.floatingWindows[stringTaskId]) {
        try {
          // 确保窗口已关闭
          if (!this.floatingWindows[stringTaskId].isDestroyed()) {
            // 这里不调用close()，因为窗口可能已经在关闭过程中
            console.log('FloatingWindowManager: 窗口已存在但未销毁');
          }
        } catch (windowError) {
          console.error('FloatingWindowManager: 检查窗口状态失败:', windowError);
        }
        delete this.floatingWindows[stringTaskId];
        console.log('FloatingWindowManager: 从窗口列表中移除任务');
      }
      
      // 清除任务数据缓存
      if (this.taskDataCache && this.taskDataCache.has(stringTaskId)) {
        this.taskDataCache.delete(stringTaskId);
        console.log('FloatingWindowManager: 已清除任务缓存:', stringTaskId);
      }
      
      console.log('FloatingWindowManager: 任务资源清理完成，任务ID:', stringTaskId);
    } catch (error) {
      console.error('FloatingWindowManager: 清理任务资源时出错:', error);
    }
  }

  // 关闭所有悬浮窗
  closeAllWindows() {
    console.log('FloatingWindowManager: 关闭所有悬浮窗');
    Object.values(this.floatingWindows).forEach(window => {
      if (!window.isDestroyed()) {
        try {
          window.close();
        } catch (error) {
          console.error('FloatingWindowManager: 关闭悬浮窗失败:', error);
        }
      }
    });
    this.floatingWindows = {};
  }
  
  // 清理所有资源
  cleanupAll() {
    console.log('FloatingWindowManager: 清理所有资源');
    
    // 清除所有请求的超时定时器
    if (this.pendingRequests) {
      this.pendingRequests.forEach((request, requestId) => {
        if (request.timeoutId) {
          try {
            clearTimeout(request.timeoutId);
          } catch (error) {
            console.error('FloatingWindowManager: 清除定时器失败:', error);
          }
        }
      });
      this.pendingRequests.clear();
    }
    
    // 关闭所有窗口
    this.closeAllWindows();
    
    // 清除缓存
    if (this.taskDataCache) {
      this.taskDataCache.clear();
    }
    
    console.log('FloatingWindowManager: 所有资源清理完成');
  }

  // 检查任务ID是否有效
  isValidTaskId(taskId) {
    return taskId !== undefined && taskId !== null && String(taskId).trim() !== '';
  }
  
  // 获取当前打开的窗口数量
  getActiveWindowsCount() {
    return Object.keys(this.floatingWindows).filter(taskId => {
      const window = this.floatingWindows[taskId];
      return window && !window.isDestroyed();
    }).length;
  }
  
  // 刷新特定任务的悬浮窗数据
  refreshTaskWindow(taskId) {
    const stringTaskId = String(taskId);
    const window = this.floatingWindows[stringTaskId];
    
    if (window && !window.isDestroyed()) {
      console.log('FloatingWindowManager: 刷新任务悬浮窗数据，任务ID:', stringTaskId);
      // 清除缓存
      this.taskDataCache.delete(stringTaskId);
      // 重新获取数据
      this.fetchTaskData(stringTaskId, window);
      return true;
    }
    
    console.warn('FloatingWindowManager: 无法刷新任务悬浮窗，任务ID不存在或已关闭:', stringTaskId);
    return false;
  }
}

module.exports = FloatingWindowManager;