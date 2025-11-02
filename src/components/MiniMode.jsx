import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTasks } from '../context/TaskContext';
import { useSoundEffects } from '../hooks/useSoundEffects';

const MiniMode = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const { tasks, addTask, toggleMiniMode } = useTasks();
  const { playAddSound, playClickSound } = useSoundEffects();
  
  // 获取所有未完成的任务（最多显示3个）
  const getIncompleteTasks = () => {
    const incomplete = [];
    
    const findIncomplete = (taskList, parentTitle = '') => {
      taskList.forEach(task => {
        if (!task.completed) {
          const displayTitle = parentTitle ? `${parentTitle} > ${task.title}` : task.title;
          incomplete.push({ ...task, displayTitle });
        }
        if (task.subTasks) {
          findIncomplete(task.subTasks, parentTitle ? `${parentTitle} > ${task.title}` : task.title);
        }
      });
    };
    
    findIncomplete(tasks);
    return incomplete.slice(0, 3);
  };
  
  const incompleteTasks = getIncompleteTasks();
  
  // 添加新任务
  const handleAddTask = (e) => {
    e.preventDefault();
    if (newTaskTitle.trim()) {
      addTask(newTaskTitle.trim());
      setNewTaskTitle('');
      playAddSound();
    }
  };
  
  // 切换展开状态
  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
    playClickSound();
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className="mini-mode"
    >
      {/* 迷你模式头部 */}
      <div className="mini-mode-header">
        <h4 className="mini-mode-title">Todo</h4>
        <div className="mini-mode-actions">
          <button 
            onClick={toggleExpand}
            className="mini-expand-button"
            aria-label={isExpanded ? '收起' : '展开'}
          >
            {isExpanded ? '−' : '+'}
          </button>
          <button 
            onClick={toggleMiniMode}
            className="mini-close-button"
            aria-label="关闭迷你模式"
          >
            ×
          </button>
        </div>
      </div>
      
      {/* 展开内容 */}
      {isExpanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="mini-mode-content"
        >
          {/* 未完成任务列表 */}
          <div className="mini-tasks">
            <h5 className="mini-section-title">未完成任务</h5>
            {incompleteTasks.length > 0 ? (
              <ul className="mini-task-list">
                {incompleteTasks.map(task => (
                  <li key={task.id} className="mini-task-item">
                    {task.displayTitle}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mini-empty-text">没有未完成的任务</p>
            )}
          </div>
          
          {/* 快速添加任务 */}
          <form onSubmit={handleAddTask} className="mini-add-form">
            <input
              type="text"
              placeholder="快速添加任务..."
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              className="mini-input"
              aria-label="快速添加任务"
            />
            <button 
              type="submit" 
              className="mini-add-button"
              disabled={!newTaskTitle.trim()}
            >
              +
            </button>
          </form>
        </motion.div>
      )}
    </motion.div>
  );
};

export default MiniMode;