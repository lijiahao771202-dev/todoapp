import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTasks } from '../context/TaskContext';
import { useSoundEffects } from '../hooks/useSoundEffects';
import DueDatePicker from './DueDatePicker';
import SubTaskList from './SubTaskList';
import FluidBackground from './FluidBackground';
import './TaskCard.css';

const TaskCard = ({ task, onToggleComplete, index = 0 }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState(task.title);
  const [hovered, setHovered] = useState(false);
  const [completionTime, setCompletionTime] = useState(null);
  const [priorityChanging, setPriorityChanging] = useState(false); // 用于优先级切换的视觉反馈
  const [isDisappearing, setIsDisappearing] = useState(false); // 用于任务完成时的分解消失动画
  const [isVisible, setIsVisible] = useState(false); // 控制入场动画

  // 入场动画效果
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, index * 100); // 根据索引延迟，创建交错效果

    return () => clearTimeout(timer);
  }, [index]);
  
  const { addTask, updateTask, deleteTask, toggleTaskComplete, reorderTasks } = useTasks();
  const { playAddSound, playCompleteSound, playDeleteSound, playClickSound } = useSoundEffects();
  
  const cardRef = useRef();
  
  // 监听任务完成状态变化，记录完成时间
  useEffect(() => {
    if (task.completed && !completionTime) {
      setCompletionTime(new Date());
    } else if (!task.completed) {
      setCompletionTime(null);
    }
  }, [task.completed, completionTime]);
  
  // 切换任务完成状态 - 添加分解消失动画
  const handleToggleComplete = () => {
    // 如果正在消失动画中，防止重复点击
    if (isDisappearing) {
      return;
    }
    
    if (task.completed) {
      // 如果任务已经是完成状态，直接切换回未完成（不播放分解动画）
      if (onToggleComplete) {
        onToggleComplete(task.id);
      } else {
        toggleTaskComplete(task.id);
      }
      playCompleteSound();
    } else {
      // 如果任务未完成，播放分解消失动画
      setIsDisappearing(true);
      playCompleteSound();
      
      // 延迟执行实际的完成操作，让动画先执行
      setTimeout(() => {
        if (onToggleComplete) {
          onToggleComplete(task.id);
        } else {
          toggleTaskComplete(task.id);
        }
        // 动画完成后重置状态（但此时任务可能已经被移除）
        setTimeout(() => setIsDisappearing(false), 100);
      }, 800); // 800ms后执行完成操作，匹配动画时长
    }
  };
  
  // 展开/折叠任务卡片
  const handleToggleExpand = () => {
    setIsExpanded(!isExpanded);
    playClickSound();
  };
  
  // 子任务添加逻辑已移至SubTaskList组件中实现
  
  // 编辑任务标题
  const handleEditTitle = (e) => {
    e.preventDefault();
    if (editedTitle.trim()) {
      updateTask(task.id, { title: editedTitle.trim() });
      setIsEditing(false);
      playClickSound();
    } else {
      setEditedTitle(task.title);
      setIsEditing(false);
    }
  };
  
  // 取消编辑
  const handleCancelEdit = () => {
    setEditedTitle(task.title);
    setIsEditing(false);
  };
  
  // 删除任务
  const handleDelete = () => {
    deleteTask(task.id);
    playDeleteSound();
  };
  
  // 更新子任务
  const handleUpdateSubtasks = (subtasks) => {
    if (updateTask) {
      updateTask(task.id, { subTasks: subtasks });
    }
  };
  
  // 切换任务优先级 - 在低（绿色）、正常（蓝色）、高（红色）和紧急（紫色）之间循环切换
  const handleTogglePriority = (e) => {
    // 如果点击的是卡片头部内的按钮或输入框，不触发优先级切换
    if (e.target.closest('button, input, form')) {
      return;
    }
    
    // 设置优先级切换状态，触发动画
    setPriorityChanging(true);
    
    let nextPriority;
    switch (task.priority) {
      case 'low':
        nextPriority = 'normal'; // 绿色 -> 蓝色
        break;
      case 'normal':
        nextPriority = 'high'; // 蓝色 -> 红色
        break;
      case 'high':
        nextPriority = 'urgent'; // 红色 -> 紫色
        break;
      case 'urgent':
        nextPriority = 'low'; // 紫色 -> 绿色
        break;
      default:
        nextPriority = 'normal'; // 默认回到正常优先级（蓝色）
    }
    
    // 延迟更新任务优先级，让颜色过渡动画先执行
    setTimeout(() => {
      updateTask(task.id, { priority: nextPriority });
      
      // 动画完成后重置状态
      setTimeout(() => setPriorityChanging(false), 600);
    }, 200);
    
    playClickSound();
  };
  
  // 格式化完成时间显示
  const formatCompletionTime = () => {
    if (!completionTime) return '';
    const now = new Date();
    const diffMs = now - completionTime;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return '刚刚完成';
    if (diffMins < 60) return `${diffMins}分钟前完成`;
    if (diffHours < 24) return `${diffHours}小时前完成`;
    return `${diffDays}天前完成`;
  };
  
  // cardRef已经在上面定义



  return (
    <motion.div
      id={`task-card-${task.id}`}
      className={`task-card ${task.completed ? 'task-completed' : ''} ${!isVisible ? 'condensing' : ''} ${isDisappearing ? 'disappearing' : ''} priority-${task.priority} ${priorityChanging ? 'priority-changing' : ''}`}
      onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{ 
          width: '100%', 
          boxSizing: 'border-box',
          backgroundColor: 'transparent',
          transition: 'all 0.2s ease',
          position: 'relative', // 确保子元素的绝对定位基于此容器
          transform: 'translateX(5px)' // 将卡片向右移动一点
        }}
      initial={{ opacity: 0, scale: 0.8, y: 50, rotate: -5 }}
      animate={{
        opacity: isVisible ? 1 : 0,
        scale: isVisible ? 1 : 0.8,
        y: isVisible ? 0 : 50,
        rotate: isVisible ? 0 : -5,
        ...(isDisappearing ? {
          scale: [1, 0],
          opacity: [1, 0],
          rotate: [0, 10],
          filter: ['blur(0px)', 'blur(5px)'],
          borderRadius: ['20px', '50px'],
          boxShadow: [
            '0 4px 12px rgba(0, 0, 0, 0.1)',
            '0 0 0 rgba(0, 0, 0, 0)'
          ],
          background: [
            'rgba(255, 255, 255, 0.2)',
            'rgba(255, 255, 255, 0)'
          ]
        } : {
          scale: 1,
          opacity: 1,
          rotate: 0,
          filter: 'blur(0px)'
        })
      }}
      transition={{
        type: "spring",
        stiffness: 260,
        damping: 20,
        delay: index * 0.1,
        ...(isDisappearing ? {
          duration: 0.8,
          ease: [0.32, 0, 0.67, 0],
          times: [0, 0.375, 0.625, 0.875, 1]
        } : {})
      }}
    >
      {/* 使用新的FluidBackground组件 - shadcn风格的流动液体效果 */}
      <FluidBackground 
        priority={task.priority} 
        intensity={task.completed ? 0.7 : 1} 
        className={task.completed ? 'completed' : ''}
        isTransitioning={priorityChanging}
      />
      
      {/* 优先级切换时的光晕效果 */}
      {priorityChanging && (
        <motion.div
          className="priority-transition-glow"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1.2 }}
          exit={{ opacity: 0, scale: 1.5 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '12px',
            background: `radial-gradient(circle at center, rgba(255, 255, 255, 0.1) 0%, transparent 70%)`,
            pointerEvents: 'none',
            zIndex: 1
          }}
        />
      )}
            {/* 任务卡片头部 - 增强的液态玻璃效果 */}
            <div className="task-card-header" style={{
              position: 'relative',
              color: task.completed ? 'rgba(255, 255, 255, 0.9)' : 'rgba(51, 51, 51, 0.85)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              zIndex: 1,
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px',
              width: '100%',
              boxSizing: 'border-box',
              overflow: 'hidden',
              cursor: 'pointer'
            }} onClick={handleTogglePriority}>
              <div className="task-card-title-container" style={{
                flex: 1,
                marginRight: '12px',
                overflow: 'hidden'
              }}>
                <button 
                  className={`task-checkbox ${task.completed ? 'completed' : ''}`}
                  onClick={handleToggleComplete}
                  aria-label={task.completed ? '标记为未完成' : '标记为完成'}
                  disabled={isDisappearing}
                  style={{ pointerEvents: isDisappearing ? 'none' : undefined }}
                >
                  <motion.span 
                    className="check-mark"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ 
                      scale: task.completed ? 1 : 0,
                      opacity: task.completed ? 1 : 0
                    }}
                    transition={{
                      duration: 0.6,
                      ease: [0.175, 0.885, 0.32, 1.275], // 弹跳效果曲线
                      type: "spring",
                      damping: 10,
                      stiffness: 200
                    }}
                    key={task.completed ? "completed" : "incomplete"} // 强制重新渲染以触发动画
                  >
                    ✓
                  </motion.span>
                </button>
                
                {isEditing ? (
                  <form onSubmit={handleEditTitle} className="edit-form">
                    <input
                      type="text"
                      value={editedTitle}
                      onChange={(e) => setEditedTitle(e.target.value)}
                      autoFocus
                      className="edit-input"
                      placeholder="任务标题"
                    />
                  </form>
                ) : (
                  <div className="title-wrapper">
                    <div className="task-title-wrapper">
                        <div className="title-priority-wrapper">
                          <div className="task-title-container">
                            <h3 
                              className={`task-title ${task.completed ? 'completed' : ''}`}
                              onClick={() => setIsEditing(true)}
                              title="点击编辑标题"
                            >
                              {task.title}
                            </h3>
                          </div>
                          <span className={`priority-badge priority-${task.priority}`}></span>
                        </div>
                        {/* 线性进度条容器 */}
                        <div className="progress-bar-container">
                          {/* 进度条背景 */}
                          <div className="progress-bar-bg">
                            {/* 带流动动画的进度填充 */}
                            <motion.div 
                              className="progress-bar-fill"
                              initial={{ width: 0 }}
                              animate={{ width: `${task.progress}%` }}
                              transition={{ duration: 0.8, ease: "easeInOut" }}
                            >
                              {/* 流动渐变效果 */}
                              <div className="progress-gradient"></div>
                            </motion.div>
                          </div>
                          {/* 进度百分比文本 */}
                          <span className="progress-text">{task.progress}%</span>
                        </div>
                      </div>
                    {task.completed && (
                      <span className="completion-info">{formatCompletionTime()}</span>
                    )}
                  </div>
                )}
              </div>
              
              {/* 按钮组 - 采用更优雅的圆形设计和合理间距 */}
              <div className="task-card-actions">
                {/* 快速添加子任务按钮 */}
                <motion.button 
                  onClick={(e) => {
                    e.stopPropagation();
                    playClickSound();
                    setIsExpanded(true);
                    
                    // 直接添加空任务并自动进入编辑状态
                    const newSubTask = addTask('', task.id);
                    
                    // 等待DOM更新后聚焦到新添加的子任务输入框
                    setTimeout(() => {
                      const subtaskItems = document.querySelectorAll('.subtask-item');
                      for (let i = subtaskItems.length - 1; i >= 0; i--) {
                        const titleElement = subtaskItems[i].querySelector('.subtask-title');
                        if (titleElement) {
                          titleElement.click(); // 点击触发编辑
                          break;
                        }
                      }
                    }, 100);
                  }}
                  className="task-action-button quick-add-button"
                  aria-label="快速添加子任务"
                  whileHover={{ scale: 1.1, backgroundColor: 'rgba(76, 175, 80, 0.9)' }}
                  whileTap={{ scale: 0.95 }}
                >
                  +
                </motion.button>
                
                {/* 截止时间按钮 */}
                <DueDatePicker
                  dueDate={task.dueDate}
                  onChange={(newDueDate) => updateTask(task.id, { dueDate: newDueDate })}
                />
                
                {/* 悬浮窗按钮 */}
                <motion.button 
                  onClick={(e) => {
                    e.stopPropagation();
                    playClickSound();
                    // 调用Electron API显示悬浮窗
                    if (window.electronAPI && window.electronAPI.showTaskFloatingWindow) {
                      window.electronAPI.showTaskFloatingWindow(task.id);
                    }
                  }}
                  className="task-action-button floating-window-button"
                  aria-label="显示悬浮窗"
                  whileHover={{ scale: 1.1, backgroundColor: 'rgba(156, 39, 176, 0.9)' }}
                  whileTap={{ scale: 0.95 }}
                  title="在桌面显示此任务的悬浮窗"
                >
                  🪟
                </motion.button>


                {/* 展开/折叠按钮 */}
                <motion.button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleExpand();
                  }}
                  className="task-action-button expand-button"
                  aria-label={isExpanded ? '折叠' : '展开'}
                  whileHover={{ scale: 1.1, backgroundColor: 'rgba(255, 255, 255, 0.3)' }}
                  whileTap={{ scale: 0.95 }}
                >
                  <motion.span
                    animate={{ rotate: isExpanded ? 90 : 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 300,
                      damping: 10,
                      mass: 0.5
                    }}
                  >
                    ▶
                  </motion.span>
                </motion.button>
                
                {/* 删除按钮 */}
                <motion.button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete();
                  }}
                  className="task-action-button delete-button"
                  aria-label="删除"
                  whileHover={{ scale: 1.1, backgroundColor: 'rgba(255, 87, 87, 0.9)' }}
                  whileTap={{ scale: 0.95 }}
                  disabled={isDisappearing}
                  style={{ pointerEvents: isDisappearing ? 'none' : undefined }}
                >
                  ×
                </motion.button>
              </div>
            </div>
            
            {/* 展开内容 - 增强动画效果 - 整合到卡片内部 */}
            <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0, overflow: 'hidden' }}
                animate={{ opacity: 1, height: 'auto', overflow: 'visible' }}
                exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
                transition={{
                  type: "spring",
                  stiffness: 200,
                  damping: 15,
                  mass: 0.3
                }}
                data-task-id={task.id}
                className="task-card-expanded-content"
                style={{
                  padding: '0 20px 5px 20px'
                }}
              >
                    {/* 子任务列表 - 子任务添加功能完全由SubTaskList组件管理 */}
                    <SubTaskList 
                      tasks={task.subTasks || []} 
                      parentId={task.id} 
                      level={1}
                      onToggleComplete={onToggleComplete}
                    />
                </motion.div>
              )}
            </AnimatePresence>
    </motion.div>
  );
};

export default TaskCard;