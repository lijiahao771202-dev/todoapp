const { contextBridge, ipcRenderer } = require('electron');

// 暴露给渲染进程的API
contextBridge.exposeInMainWorld('electronAPI', {
  // 获取任务数据
  getTaskData: async (taskId) => {
    try {
      const result = await ipcRenderer.invoke('get-task-data', taskId);
      console.log('获取任务数据结果:', result);
      return result;
    } catch (error) {
      console.error('获取任务数据失败:', error);
      throw error;
    }
  },
  
  // 切换任务完成状态
  toggleTaskComplete: async (taskId) => {
    try {
      const result = await ipcRenderer.invoke('toggle-task-complete', taskId);
      console.log('切换任务完成状态结果:', result);
      return result;
    } catch (error) {
      console.error('切换任务完成状态失败:', error);
      throw error;
    }
  },
  
  // 更新任务标题
  updateTaskTitle: async (taskId, title) => {
    try {
      const result = await ipcRenderer.invoke('update-task-title', taskId, title);
      console.log('更新任务标题结果:', result);
      return result;
    } catch (error) {
      console.error('更新任务标题失败:', error);
      throw error;
    }
  },
  
  // 显示任务悬浮窗
  showTaskFloatingWindow: async (taskId) => {
    try {
      const result = await ipcRenderer.invoke('show-task-floating-window', taskId);
      console.log('显示任务悬浮窗结果:', result);
      return result;
    } catch (error) {
      console.error('显示任务悬浮窗失败:', error);
      throw error;
    }
  },
  
  // 监听任务数据请求（悬浮窗使用）
  onTaskDataRequest: (callback) => {
    // 使用ipcRenderer.on来注册事件监听器，返回清理函数
    const listener = (event, request) => {
      try {
        callback(event, request);
      } catch (error) {
        console.error('任务数据请求回调执行失败:', error);
      }
    };
    
    // 监听多个可能的事件名称以保持兼容性
    ipcRenderer.on('get-task-data', listener);
    ipcRenderer.on('update-task-data', (event, { taskId }) => listener(event, taskId));
    
    // 返回清理函数
    const cleanup = () => {
      ipcRenderer.removeListener('get-task-data', listener);
      ipcRenderer.removeListener('update-task-data', listener);
      console.log('清理任务数据请求监听器');
    };
    
    return cleanup;
  },
  
  // 发送任务数据响应
  sendTaskDataResponse: (requestId, taskData) => {
    try {
      ipcRenderer.send('task-data-response', { requestId, taskData });
      console.log('发送任务数据响应:', { requestId, taskData });
    } catch (error) {
      console.error('发送任务数据响应失败:', error);
      throw error;
    }
  },
  
  // 监听悬浮窗关闭事件
  onFloatingWindowClosed: (callback) => {
    const listener = (event, data) => {
      try {
        callback(data);
      } catch (error) {
        console.error('悬浮窗关闭事件回调执行失败:', error);
      }
    };
    
    ipcRenderer.on('floating-window-closed', listener);
    
    const cleanup = () => {
      ipcRenderer.removeListener('floating-window-closed', listener);
      console.log('清理悬浮窗关闭事件监听器');
    };
    
    return cleanup;
  },
  
  // 通用的IPC发送方法（供悬浮窗使用）
  send: (channel, ...args) => {
    try {
      ipcRenderer.send(channel, ...args);
      console.log(`IPC发送: ${channel}`, args);
    } catch (error) {
      console.error(`IPC发送失败: ${channel}`, error);
      throw error;
    }
  },
  
  // 监听任务数据响应事件
  onTaskDataResponse: (callback) => {
    const listener = (event, data) => {
      try {
        callback(event, data);
      } catch (error) {
        console.error('任务数据响应事件回调执行失败:', error);
      }
    };
    
    ipcRenderer.on('task-data-response', listener);
    
    const cleanup = () => {
      ipcRenderer.removeListener('task-data-response', listener);
      console.log('清理任务数据响应事件监听器');
    };
    
    return cleanup;
  },
  
  // 监听任务数据错误事件
  onTaskDataError: (callback) => {
    const listener = (event, error) => {
      try {
        callback(event, error);
      } catch (error) {
        console.error('任务数据错误事件回调执行失败:', error);
      }
    };
    
    ipcRenderer.on('task-data-error', listener);
    
    const cleanup = () => {
      ipcRenderer.removeListener('task-data-error', listener);
      console.log('清理任务数据错误事件监听器');
    };
    
    return cleanup;
  },
  
  // 关闭悬浮窗
  closeFloatingWindow: () => {
    try {
      ipcRenderer.send('close-floating-window');
      console.log('发送关闭悬浮窗请求');
    } catch (error) {
      console.error('发送关闭悬浮窗请求失败:', error);
      throw error;
    }
  },
  
  // 切换任务完成状态（直接发送）
  toggleTaskComplete: (taskId) => {
    try {
      ipcRenderer.send('toggle-task-complete', taskId);
      console.log('发送切换任务完成状态请求:', taskId);
    } catch (error) {
      console.error('发送切换任务完成状态请求失败:', error);
      throw error;
    }
  },
  
  // 通知窗口已关闭
  notifyWindowClosed: (taskId) => {
    try {
      ipcRenderer.send('notify-window-closed', taskId);
      console.log('发送窗口关闭通知:', taskId);
    } catch (error) {
      console.error('发送窗口关闭通知失败:', error);
      throw error;
    }
  },
  
  // 开始拖动窗口
  startDragWindow: () => {
    try {
      ipcRenderer.send('start-drag-window');
      console.log('发送开始拖动窗口请求');
    } catch (error) {
      console.error('发送开始拖动窗口请求失败:', error);
      throw error;
    }
  }
});