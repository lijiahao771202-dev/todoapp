import React, { createContext, useContext, useReducer, useEffect } from 'react';

// 创建上下文
const TaskContext = createContext();

// 初始状态
const initialState = {
  tasks: [
    {
      id: '1',
      title: '测试任务1',
      completed: false,
      createdAt: new Date().toISOString(),
      subTasks: [],
      priority: 'normal',
      dueDate: null
    },
    {
      id: '2',
      title: '测试任务2',
      completed: false,
      createdAt: new Date().toISOString(),
      subTasks: [],
      priority: 'high',
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
    }
  ],
  history: [] // 添加历史任务状态
};

// Reducer 函数处理任务状态变更
function taskReducer(state, action) {
  switch (action.type) {
    case 'SET_TASKS':
      return { ...state, tasks: action.payload };
    case 'SET_HISTORY':
      return { ...state, history: action.payload };
    case 'ADD_TO_HISTORY':
      return { ...state, history: [action.payload, ...state.history] };
    
    case 'ADD_TASK':
      const newTasks = [...state.tasks];
      if (action.payload.parentId) {
        // 添加子任务
        const addSubTask = (tasks, parentId, newTask) => {
          return tasks.map(task => {
            if (task.id === parentId) {
              return {
                ...task,
                subTasks: [...(task.subTasks || []), newTask]
              };
            }
            if (task.subTasks) {
              return {
                ...task,
                subTasks: addSubTask(task.subTasks, parentId, newTask)
              };
            }
            return task;
          });
        };
        return { ...state, tasks: addSubTask(newTasks, action.payload.parentId, action.payload.task) };
      } else {
        // 添加总任务
        return { ...state, tasks: [...newTasks, action.payload.task] };
      }
    
    case 'UPDATE_TASK':
      const updateTaskRecursive = (tasks, taskId, updates) => {
        return tasks.map(task => {
          if (task.id === taskId) {
            return { ...task, ...updates };
          }
          if (task.subTasks) {
            return {
              ...task,
              subTasks: updateTaskRecursive(task.subTasks, taskId, updates)
            };
          }
          return task;
        });
      };
      return { ...state, tasks: updateTaskRecursive(state.tasks, action.payload.taskId, action.payload.updates) };
    
    case 'DELETE_TASK':
      const deleteTaskRecursive = (tasks, taskId) => {
        return tasks.filter(task => {
          if (task.id === taskId) return false;
          if (task.subTasks) {
            task.subTasks = deleteTaskRecursive(task.subTasks, taskId);
          }
          return true;
        });
      };
      return { ...state, tasks: deleteTaskRecursive(state.tasks, action.payload) };
    
    case 'TOGGLE_TASK_COMPLETE':
      const toggleCompleteRecursive = (tasks, taskId) => {
        return tasks.map(task => {
          if (task.id === taskId) {
            return { ...task, completed: !task.completed };
          }
          if (task.subTasks) {
            return {
              ...task,
              subTasks: toggleCompleteRecursive(task.subTasks, taskId)
            };
          }
          return task;
        });
      };
      return { ...state, tasks: toggleCompleteRecursive(state.tasks, action.payload) };
    
    default:
      return state;
  }
}

// 计算任务完成进度
export function calculateProgress(task) {
  if (!task.subTasks || task.subTasks.length === 0) {
    return task.completed ? 100 : 0;
  }
  
  let total = 0;
  let completed = 0;
  
  const countTasks = (tasks) => {
    tasks.forEach(t => {
      total++;
      if (t.completed) completed++;
      if (t.subTasks) countTasks(t.subTasks);
    });
  };
  
  countTasks(task.subTasks);
  return total > 0 ? Math.round((completed / total) * 100) : 0;
}

// Context Provider 组件
export function TaskProvider({ children }) {
  const [state, dispatch] = useReducer(taskReducer, initialState);
  
  // 从 localStorage 加载任务和历史
  useEffect(() => {
    const savedTasks = localStorage.getItem('todoTasks');
    const savedHistory = localStorage.getItem('todoHistory');
    
    if (savedTasks) {
      dispatch({ type: 'SET_TASKS', payload: JSON.parse(savedTasks) });
    } else {
      // 如果没有保存的任务，使用初始测试任务
      // 没有保存的任务，使用初始任务
      dispatch({ type: 'SET_TASKS', payload: initialState.tasks });
    }
    
    if (savedHistory) {
      dispatch({ type: 'SET_HISTORY', payload: JSON.parse(savedHistory) });
    }
  }, []);
  
  // 保存任务和历史到 localStorage
  useEffect(() => {
    const saveTimeout = setTimeout(() => {
      localStorage.setItem('todoTasks', JSON.stringify(state.tasks));
    }, 100);
    
    return () => clearTimeout(saveTimeout);
  }, [state.tasks]);

  // 保存任务连接到 localStorage
  useEffect(() => {
    const saveTimeout = setTimeout(() => {
      localStorage.setItem('todoConnections', JSON.stringify(state.taskConnections));
    }, 100);
    
    return () => clearTimeout(saveTimeout);
  }, [state.taskConnections]);
  
  useEffect(() => {
    const saveTimeout = setTimeout(() => {
      localStorage.setItem('todoHistory', JSON.stringify(state.history));
    }, 100);
    
    return () => clearTimeout(saveTimeout);
  }, [state.history]);
  
  // 添加任务
  const addTask = (title, parentId = null, dueDate = null) => {
    const newTask = {
      id: Date.now().toString(),
      title,
      completed: false,
      createdAt: new Date().toISOString(),
      subTasks: [],
      priority: 'normal',
      dueDate
    };
    dispatch({ type: 'ADD_TASK', payload: { task: newTask, parentId } });
    return newTask;
  };
  
  // 更新任务
  const updateTask = (taskId, updates) => {
    dispatch({ type: 'UPDATE_TASK', payload: { taskId, updates } });
  };
  
  // 删除任务
  const deleteTask = (taskId) => {
    dispatch({ type: 'DELETE_TASK', payload: taskId });
  };
  


  // 切换任务完成状态
  const toggleTaskComplete = (taskId) => {
    // 先检查是否是主任务
    const taskIndex = state.tasks.findIndex(task => task.id === taskId);
    
    if (taskIndex !== -1) {
      // 是主任务，先获取当前状态
      const task = state.tasks[taskIndex];
      
      if (!task.completed) {
        // 如果当前未完成，标记为完成并移动到历史
        const completedTask = {
          ...task,
          completed: true,
          completedAt: new Date().toISOString()
        };
        
        // 添加到历史记录
        dispatch({ type: 'ADD_TO_HISTORY', payload: completedTask });
        
        // 从主任务列表中移除
        const updatedTasks = state.tasks.filter(t => t.id !== taskId);
        dispatch({ type: 'SET_TASKS', payload: updatedTasks });
        
        // 返回 true 表示任务被移动到历史记录
        return true;
      } else {
        // 如果当前已完成，直接切换
        dispatch({ type: 'TOGGLE_TASK_COMPLETE', payload: taskId });
        return false;
      }
    } else {
      // 是子任务，正常切换状态
      dispatch({ type: 'TOGGLE_TASK_COMPLETE', payload: taskId });
      return false;
    }
  };
  
  // 重新排序任务
  const reorderTasks = (sourceIndex, destinationIndex, parentId = null) => {
    // 重排序任务操作
    
    // 验证参数
    if (typeof sourceIndex !== 'number' || typeof destinationIndex !== 'number') {
      // 无效的索引参数，返回空数组
      return;
    }
    
    if (sourceIndex === destinationIndex) {
      return;
    }
    
    if (sourceIndex < 0 || destinationIndex < 0) {
      // 索引不能为负数，跳过处理
      return;
    }
    
    // 直接操作当前任务数组
    const currentTasks = [...state.tasks];
    
    if (!parentId) {
      // 主任务重排序
      if (sourceIndex >= currentTasks.length || destinationIndex >= currentTasks.length) {
        // 索引超出范围，跳过处理
        return;
      }
      
      const [movedTask] = currentTasks.splice(sourceIndex, 1);
      currentTasks.splice(destinationIndex, 0, movedTask);
      
      dispatch({ type: 'SET_TASKS', payload: currentTasks });
    } else {
      // 子任务重排序
      const newTasks = currentTasks.map(task => {
        if (task.id === parentId && task.subTasks) {
          const subTasks = [...task.subTasks];
          if (sourceIndex >= subTasks.length || destinationIndex >= subTasks.length) {
            // 子任务索引超出范围，跳过处理
            return task;
          }
          
          const [movedSubTask] = subTasks.splice(sourceIndex, 1);
          subTasks.splice(destinationIndex, 0, movedSubTask);
          return { ...task, subTasks };
        }
        return task;
      });
      
      dispatch({ type: 'SET_TASKS', payload: newTasks });
    }
  };
  
  // 获取总任务列表
  const getMainTasks = () => {
    return state.tasks.map(task => ({
      ...task,
      progress: calculateProgress(task)
    }));
  };
  
  // 安全的setTasks函数
  const safeSetTasks = (newTasks) => {
    // 请使用reorderTasks函数进行拖拽排序
    dispatch({ type: 'SET_TASKS', payload: newTasks });
  };

  // 提供给子组件的值
  const value = {
    tasks: state.tasks,
    history: state.history,
    setTasks: safeSetTasks,
    setHistory: (newHistory) => dispatch({ type: 'SET_HISTORY', payload: newHistory }),
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    reorderTasks,
    getMainTasks
  };


  
  return (
    <TaskContext.Provider value={value}>
      {children}
    </TaskContext.Provider>
  );
}

// 自定义 Hook 用于访问上下文
export function useTasks() {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error('useTasks must be used within a TaskProvider');
  }
  return context;
}

// 兼容旧版本的 Hook
export const useTask = useTasks;