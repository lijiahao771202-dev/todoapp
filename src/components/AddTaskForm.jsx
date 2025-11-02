import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTasks } from '../context/TaskContext';
import { useSoundEffects } from '../hooks/useSoundEffects';

const AddTaskForm = ({ onClose }) => {
  const [taskTitle, setTaskTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addTask } = useTasks();
  const { playAddSound, playClickSound } = useSoundEffects();
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (taskTitle.trim() && !isSubmitting) {
      setIsSubmitting(true);
      
      try {
        // 添加任务
        addTask(taskTitle.trim());
        setTaskTitle('');
        playAddSound();
        
        // 添加成功后关闭表单
        if (onClose) {
          setTimeout(() => {
            onClose();
          }, 300);
        }
      } catch (error) {
        // 添加任务失败，静默处理
      } finally {
        setIsSubmitting(false);
      }
    }
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="add-task-form-container"
    >
      <form onSubmit={handleSubmit} className="add-task-form">
        <input
          type="text"
          placeholder="输入新任务标题..."
          value={taskTitle}
          onChange={(e) => setTaskTitle(e.target.value)}
          className="task-input"
          disabled={isSubmitting}
          aria-label="新任务标题"
        />
        <button 
          type="submit" 
          className="add-task-button"
          disabled={!taskTitle.trim() || isSubmitting}
          onClick={() => playClickSound()}
        >
          {isSubmitting ? '添加中...' : '添加任务'}
        </button>
      </form>
    </motion.div>
  );
};

export default AddTaskForm;