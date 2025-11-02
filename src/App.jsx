import React, { useState, useEffect, useRef, memo, lazy, Suspense } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { motion } from 'framer-motion';
import { TaskProvider, useTasks } from './context/TaskContext.jsx';
import TaskList from './components/TaskList';
import AddTaskForm from './components/AddTaskForm';
import BallpitBackground from './components/BallpitBackground';
import { calculateProgress } from './context/TaskContext.jsx';
import './App.css';

// 预先导入并创建稳定的历史页面组件
// 将其移出AppContent组件，彻底隔离鼠标移动的影响
const HistoryPage = lazy(() => import('./components/HistoryPage'));
const StableHistoryPage = memo(() => <HistoryPage />);

// 创建一个稳定的包装组件来隔离BallpitBackground，防止鼠标移动导致的重新渲染
const StableBallpitBackground = memo(({ position }) => {
  // 使用固定的配置值，避免任何动态变化导致的重新渲染
  const fixedColors = [
    0xFF6B6B, 0x4ECDC4, 0x45B7D1, 0xFFA5A5,
    0xFFD93D, 0x6BCB77, 0xA06CD5, 0xF9A826
  ];
  
  return (
    <BallpitBackground 
      count={60}
      gravity={0.4}
      friction={0.99}
      initialPosition={position}
      colors={fixedColors}
      maxSize={0.8}
      minSize={0.4}
      opacity={0.95}
      maxVelocity={0.2}
    />
  );
});

// 为React.memo提供自定义比较函数，确保只有当position真正变化时才重新渲染
StableBallpitBackground.displayName = 'StableBallpitBackground';

// 主应用内容组件
function AppContent() {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showBallpit, setShowBallpit] = useState(false); // 控制球体效果显示
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 }); // 追踪鼠标位置
  const [ballpitPosition, setBallpitPosition] = useState(null); // 专门用于球体出现位置
  const [currentPage, setCurrentPage] = useState('tasks'); // 'tasks' 或 'history'
  const { tasks, toggleTaskComplete } = useTasks();
  const appRef = useRef(null);
  
  // 追踪鼠标位置
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (appRef.current) {
        const rect = appRef.current.getBoundingClientRect();
        setMousePosition({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        });
      }
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);
  
  // 检查是否有已完成的任务
  const hasCompletedTasks = () => {
    const checkCompleted = (taskList) => {
      for (const task of taskList) {
        if (task.completed) return true;
        if (task.subTasks && checkCompleted(task.subTasks)) return true;
      }
      return false;
    };
    return checkCompleted(tasks);
  };
  
  // 查找任务函数
  const findTaskById = (taskList, taskId) => {
    for (const task of taskList) {
      if (task.id === taskId) return task;
      if (task.subTasks) {
        const found = findTaskById(task.subTasks, taskId);
        if (found) return found;
      }
    }
    return null;
  };
  
  // 增强的切换任务完成状态函数，会触发球体效果
  const enhancedToggleTaskComplete = (taskId) => {
    // 先找到任务当前状态
    const task = findTaskById(tasks, taskId);
    const wasCompleted = task?.completed || false;
    
    // 只有在任务当前未完成时，才计划显示气球效果
    // 这确保只有在标记任务为完成时才会触发气球，而不是取消完成时
    const shouldShowBalloon = !wasCompleted && mousePosition && mousePosition.x !== undefined && mousePosition.y !== undefined;
    const clickPosition = shouldShowBalloon ? { x: mousePosition.x, y: mousePosition.y } : null;
    
    // 执行切换操作
    toggleTaskComplete(taskId);
    
    // 只有在应该显示气球时才触发效果
    if (shouldShowBalloon && clickPosition) {
      // 使用点击时的精确鼠标位置作为球体出现位置
      setBallpitPosition(clickPosition);
      setShowBallpit(true);
      
      // 延长动画时间到8秒，提供更完整的视觉体验
      setTimeout(() => {
        setShowBallpit(false);
        setBallpitPosition(null); // 清除位置，确保下次重新计算
      }, 8000); // 8秒后隐藏
    }
  };
  
  // 历史页面组件已在外部定义
  
  // 监听任务状态切换请求
  useEffect(() => {
    const handleToggleTaskComplete = (event, taskId) => {
      const task = findTaskById(tasks, taskId);
      if (task) {
        enhancedToggleTaskComplete(taskId);
      }
    };

    const handleUpdateTaskTitle = (event, { taskId, title }) => {
      const task = findTaskById(tasks, taskId);
      if (task) {
        task.title = title;
        // 触发任务更新事件
        window.dispatchEvent(new CustomEvent('task-updated', { detail: task }));
      }
    };

    // 悬浮窗功能已移除

    // 监听来自主进程的任务操作请求
    window.addEventListener('toggle-task-complete', handleToggleTaskComplete);
    window.addEventListener('update-task-title', handleUpdateTaskTitle);

    return () => {
      window.removeEventListener('toggle-task-complete', handleToggleTaskComplete);
      window.removeEventListener('update-task-title', handleUpdateTaskTitle);
    };
  }, [tasks]); // 依赖于任务列表
  
  // 监听任务变化，更新球体效果状态
  useEffect(() => {
    // 即使有已完成的任务，默认也不显示球体
    // 球体只在点击完成任务时出现
  }, [tasks]);

  // 处理任务数据响应
  const handleTaskDataResponse = (requestId, taskData) => {
    // 确保请求ID是字符串类型 - 即使是对象也转换为字符串
    const stringRequestId = String(requestId || '');
    console.log('处理任务数据响应，请求ID:', stringRequestId);
    
    // 尝试从请求ID中提取任务ID，用于特定任务ID的事件通信
    let taskId = null;
    if (stringRequestId.includes('floating-window-')) {
      // 格式1: floating-window-{taskId}-{timestamp}
      const matches = stringRequestId.match(/floating-window-(\w+)-\d+/);
      if (matches && matches[1]) {
        taskId = matches[1];
      } else {
        // 尝试提取floating-window-之后的部分
        const parts = stringRequestId.split('-');
        if (parts.length > 2) {
          taskId = parts[2];
        }
      }
    } else {
      // 如果不是标准格式，尝试将整个requestId作为任务ID
      taskId = stringRequestId;
    }
    
    console.log('提取的任务ID:', taskId);
    
    // 准备响应数据 - 确保所有字段格式正确
    const response = {
      requestId: stringRequestId,
      taskData: taskData || null,
      timestamp: Date.now(),
      success: !!taskData
    };
    
    console.log('发送任务数据响应:', response);
    
    // 发送响应的计数，用于记录成功的方式
    let sendSuccess = false;
    
    // 方式1: 使用send方法发送通用任务数据响应事件
    try {
      if (window.electronAPI && typeof window.electronAPI.send === 'function') {
        window.electronAPI.send('task-data-response', response);
        console.log('方式1: 成功发送任务数据响应');
        sendSuccess = true;
      } else {
        console.warn('方式1: window.electronAPI.send不可用');
      }
    } catch (error) {
      console.error('方式1: 发送任务数据响应失败:', error);
    }
    
    // 方式2: 使用特定任务ID的事件通信（作为补充，即使方式1成功也发送）
    if (taskId) {
      try {
        const specificEventName = `task-data-response-${taskId}`;
        if (window.electronAPI && typeof window.electronAPI.send === 'function') {
          window.electronAPI.send(specificEventName, response);
          console.log(`方式2: 成功发送特定任务ID响应: ${specificEventName}`);
          sendSuccess = true;
        }
      } catch (error) {
        console.error('方式2: 发送特定任务ID响应失败:', error);
      }
    }
    
    // 方式3: 使用特定的API方法
    try {
      if (window.electronAPI && typeof window.electronAPI.sendTaskDataResponse === 'function') {
        window.electronAPI.sendTaskDataResponse(response);
        console.log('方式3: 成功发送任务数据响应（通过专用API）');
        sendSuccess = true;
      }
    } catch (error) {
      console.error('方式3: 发送任务数据响应失败:', error);
    }
    
    // 方式4: 使用DOM事件作为最后手段
    if (!sendSuccess) {
      try {
        window.dispatchEvent(new CustomEvent('task-data-response', {
          detail: response
        }));
        console.log('方式4: 成功发送任务数据响应（通过DOM事件）');
        sendSuccess = true;
      } catch (error) {
        console.error('方式4: 发送任务数据响应失败:', error);
      }
    }
    
    // 如果所有方式都失败，记录最终失败
    if (!sendSuccess) {
      console.error('所有发送任务数据响应的方式都失败了');
    }
  };

  // 处理任务数据请求
  useEffect(() => {
    console.log('设置任务数据请求监听器');
    
    const handleTaskDataRequest = (event, request) => {
      console.log('收到悬浮窗任务数据请求:', request);
      
      // 确保请求对象存在
      if (!request) {
        console.error('无效的任务数据请求');
        return;
      }
      
      // 标准化请求格式，支持多种输入形式
      let normalizedRequest = request;
      let requestId = null;
      let taskId = null;
      
      // 处理不同类型的请求参数
      if (typeof normalizedRequest === 'string') {
        // 直接字符串形式的任务ID
        taskId = normalizedRequest;
        requestId = `floating-window-${taskId}-${Date.now()}`;
      } else if (normalizedRequest.taskId) {
        // 对象形式，包含taskId属性
        taskId = String(normalizedRequest.taskId);
        requestId = normalizedRequest.requestId || `floating-window-${taskId}-${Date.now()}`;
      } else if (normalizedRequest.requestId) {
        // 对象形式，包含requestId属性
        requestId = String(normalizedRequest.requestId);
        
        // 从requestId中提取任务ID，支持多种格式
        // 格式1: floating-window-{taskId}-{timestamp}
        // 格式2: {taskId}
        // 格式3: any-string-containing-{taskId}
        if (requestId.includes('floating-window-')) {
          const matches = requestId.match(/floating-window-(\w+)-\d+/);
          if (matches && matches[1]) {
            taskId = matches[1];
          } else {
            // 尝试提取floating-window-之后的部分
            const parts = requestId.split('-');
            if (parts.length > 2) {
              taskId = parts[2];
            }
          }
        } else {
          // 如果不是标准格式，尝试将整个requestId作为任务ID
          taskId = requestId;
        }
      } else {
        // 如果没有明确的任务ID，尝试将整个对象作为任务ID
        taskId = String(normalizedRequest);
        requestId = `floating-window-${taskId}-${Date.now()}`;
      }
      
      // 确保任务ID是字符串类型
      taskId = String(taskId);
      console.log('查找任务，任务ID:', taskId);
      
      // 查找对应的任务，传入tasks参数
      const task = findTaskById(tasks, taskId);
      
      // 使用统一的响应处理函数
      handleTaskDataResponse(requestId, task);
    };
    
    // 处理request-task-data事件（来自FloatingWindowManager的请求）
    const handleRequestTaskData = (event, taskId) => {
      console.log('收到request-task-data请求，任务ID:', taskId);
      
      if (!taskId) {
        console.error('无效的任务ID');
        return;
      }
      
      // 查找对应的任务
      const task = findTaskById(tasks, String(taskId));
      console.log('找到任务:', task);
      
      // 发送响应回主进程
      if (window.electronAPI && window.electronAPI.send) {
        try {
          window.electronAPI.send('task-data-response', {
            taskData: task || null,
            success: !!task,
            timestamp: Date.now()
          });
          console.log('成功发送任务数据响应到主进程');
        } catch (error) {
          console.error('发送任务数据响应失败:', error);
        }
      }
    };
    
    // 添加监听器 - 同时支持旧API和新API方式
    let cleanupFunction;
    try {
      // 检查是否在Electron环境中
      if (typeof window.electronAPI !== 'undefined') {
        // 尝试使用新的API方式注册监听器
        cleanupFunction = window.electronAPI.onTaskDataRequest(handleTaskDataRequest);
        console.log('使用onTaskDataRequest设置任务数据请求监听器成功');
      } else {
        console.log('不在Electron环境中，跳过onTaskDataRequest设置');
      }
    } catch (error) {
      console.error('使用onTaskDataRequest设置监听器失败，尝试备用方式:', error);
      
      // 备用监听方式
      try {
        if (window.electronAPI && typeof window.electronAPI.on === 'function') {
          window.electronAPI.on('get-task-data', handleTaskDataRequest);
          cleanupFunction = () => window.electronAPI.off('get-task-data', handleTaskDataRequest);
          console.log('使用window.electronAPI.on设置任务数据请求监听器成功');
        }
      } catch (fallbackError) {
        console.error('设置任务数据请求监听器失败:', fallbackError);
      }
    }
    
    // 添加request-task-data监听器
    let requestTaskDataCleanup;
    try {
      if (typeof window.electronAPI !== 'undefined' && window.electronAPI && typeof window.electronAPI.on === 'function') {
        window.electronAPI.on('request-task-data', handleRequestTaskData);
        requestTaskDataCleanup = () => window.electronAPI.off('request-task-data', handleRequestTaskData);
        console.log('使用window.electronAPI.on设置request-task-data监听器成功');
      } else {
        console.log('不在Electron环境中或API不可用，跳过request-task-data监听器设置');
      }
    } catch (error) {
      console.error('设置request-task-data监听器失败:', error);
    }
    
    // 清理函数
    return () => {
      if (cleanupFunction) {
        cleanupFunction();
        console.log('清理任务数据请求监听器');
      }
      if (requestTaskDataCleanup) {
        requestTaskDataCleanup();
        console.log('清理request-task-data监听器');
      }
    };
  }, [tasks]);

  
  const toggleAddForm = () => {
    setShowAddForm(!showAddForm);
  };
  
  return (
    <div className="app" ref={appRef} style={{ backgroundColor: 'lightblue', minHeight: '100vh', padding: '20px' }}>
      
      {/* 页面导航 - 居中显示 */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        style={{
          position: 'absolute',
          top: '20px',
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          zIndex: 10,
          backgroundColor: 'rgba(255, 255, 255, 0.15)',
          backdropFilter: 'blur(10px)',
          borderRadius: '12px',
          padding: '8px',
          gap: '8px',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          width: 'fit-content',
          margin: '0 auto'
        }}
      >
        <button
          onClick={() => setCurrentPage('tasks')}
          style={{
            padding: '10px 20px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: currentPage === 'tasks' ? '600' : '400',
            backgroundColor: currentPage === 'tasks' ? 'rgba(255, 255, 255, 0.9)' : 'transparent',
            color: currentPage === 'tasks' ? '#2c3e50' : 'rgba(255, 255, 255, 0.9)',
            transition: 'all 0.2s ease',
            minWidth: '80px'
          }}
          onMouseEnter={(e) => {
            if (currentPage !== 'tasks') {
              e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
            }
          }}
          onMouseLeave={(e) => {
            if (currentPage !== 'tasks') {
              e.target.style.backgroundColor = 'transparent';
            }
          }}
        >
          任务
        </button>
        <button
          onClick={() => setCurrentPage('history')}
          style={{
            padding: '10px 20px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: currentPage === 'history' ? '600' : '400',
            backgroundColor: currentPage === 'history' ? 'rgba(255, 255, 255, 0.9)' : 'transparent',
            color: currentPage === 'history' ? '#2c3e50' : 'rgba(255, 255, 255, 0.9)',
            transition: 'all 0.2s ease',
            minWidth: '80px'
          }}
          onMouseEnter={(e) => {
            if (currentPage !== 'history') {
              e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
            }
          }}
          onMouseLeave={(e) => {
            if (currentPage !== 'history') {
              e.target.style.backgroundColor = 'transparent';
            }
          }}
        >
          历史
        </button>
      </motion.div>
        {/* Ballpit 背景效果 - 只有当有完成的任务且球体位置有效时显示 */}
        {showBallpit && ballpitPosition && (
          // 创建一个完全隔离的容器，防止鼠标移动和任何事件干扰动画
          <div style={{ 
            position: 'absolute', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            pointerEvents: 'none', 
            zIndex: 0,
            isolation: 'isolate'
          }}>
            {/* 使用稳定的包装组件，避免鼠标移动导致的重新渲染 */}
            <StableBallpitBackground 
              position={ballpitPosition}
            />
          </div>
        )}
        {/* 背景遮罩层，确保内容清晰可见 */}
        <div className="background-overlay" />
      
      {/* 主内容 */}
      
      {/* 主内容 */}
      <div className="main-content" style={{ marginTop: '80px' }}>
        
        <main className="app-main">
          {currentPage === 'tasks' ? (
            <motion.section
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="tasks-section"
            >
              <div className="section-header">
                <h2 className="section-title">我的任务</h2>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="add-task-plus-button"
                  onClick={toggleAddForm}
                  aria-label="添加任务"
                >
                  +
                </motion.button>
              </div>
              
              {showAddForm && <AddTaskForm onClose={toggleAddForm} />}
              <TaskList onToggleComplete={enhancedToggleTaskComplete} />
            </motion.section>
          ) : (
            <Suspense fallback={<div>加载中...</div>}>
              <StableHistoryPage />
            </Suspense>
          )}
        </main>
      </div>
    </div>
  );
}

// 主应用组件，提供任务上下文和拖拽支持
function App() {
  return (
    <DndProvider backend={HTML5Backend}>
      <TaskProvider>
        <AppContent />
      </TaskProvider>
    </DndProvider>
  );
}

export default App;
