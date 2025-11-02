import React, { useMemo, useEffect, useState } from 'react';
import { useTasks } from '../context/TaskContext';
import { motion } from 'framer-motion';

// 历史任务卡片组件
const HistoryTaskCard = ({ task, onDelete, glassMorphism = false }) => {
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // 计算完成进度
  const calculateProgress = (task) => {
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
  };

  // 根据是否在弹窗中显示来决定样式
  const cardStyle = glassMorphism ? {
    // 弹窗内的液态玻璃样式
    background: 'rgba(255, 255, 255, 0.6)',
    borderRadius: '18px',
    padding: '18px',
    marginBottom: '16px',
    boxShadow: '0 6px 20px rgba(0, 0, 0, 0.1), 0 0 0 1px rgba(255, 255, 255, 0.3)',
    backdropFilter: 'blur(15px)',
    border: '1px solid rgba(255, 255, 255, 0.7)',
    position: 'relative',
    overflow: 'hidden',
    // 液态玻璃特有的光泽效果
    backgroundImage: 'linear-gradient(135deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0.05) 100%)'
  } : {
    // 原有的液态玻璃效果
    background: 'rgba(255, 255, 255, 0.45)',
    borderRadius: '16px',
    padding: '16px',
    marginBottom: '16px',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(255, 255, 255, 0.2)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.9)',
    position: 'relative',
    overflow: 'hidden'
  };

  const hoverStyle = glassMorphism ? {
    scale: 1.02,
    boxShadow: '0 8px 25px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(255, 255, 255, 0.4)',
    transition: { type: 'spring', stiffness: 400, damping: 10 }
  } : {
    scale: 1.02,
    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(255, 255, 255, 0.2)',
    transition: { type: 'spring', stiffness: 400, damping: 10 }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="history-task-card"
      style={cardStyle}
      whileHover={hoverStyle}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
        <h3 style={{
          margin: 0,
          color: '#333',
          fontSize: '18px',
          fontWeight: '600',
          flex: 1
        }}>
          {task.title}
        </h3>
        
        <button
          onClick={() => onDelete(task.id)}
          style={{
            background: 'none',
            border: 'none',
            color: '#e74c3c',
            cursor: 'pointer',
            padding: '6px 10px',
            borderRadius: '4px',
            fontSize: '12px',
            transition: 'background 0.2s ease',
            marginLeft: '16px'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'rgba(231, 76, 60, 0.1)';
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'none';
          }}
        >
          删除
        </button>
      </div>
      
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        color: '#666',
        fontSize: '14px',
        marginBottom: '12px'
      }}>
        <div>完成时间: {formatDate(task.completedAt)}</div>
        {task.subTasks && task.subTasks.length > 0 && (
          <div>完成进度: {calculateProgress(task)}%</div>
        )}
      </div>
      
      {/* 子任务显示区域 */}
        {task.subTasks && task.subTasks.length > 0 && (
          <div style={{
            marginTop: '12px',
            padding: '16px',
            borderTop: '1px solid rgba(255, 255, 255, 0.4)',
            background: 'rgba(255, 255, 255, 0.25)',
            borderRadius: '10px',
            backdropFilter: 'blur(10px)'
          }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '500', color: '#555' }}>
              子任务 ({task.subTasks.filter(t => t.completed).length}/{task.subTasks.length}):
            </h4>
            <div style={{ marginTop: '8px' }}>
              {task.subTasks.map((subTask) => (
                <div key={subTask.id || Math.random()} style={{
                  display: 'flex',
                  alignItems: 'center',
                  marginBottom: '6px',
                  fontSize: '14px',
                  color: subTask.completed ? '#27ae60' : '#666'
                }}>
                  <span style={{
                    marginRight: '8px',
                    fontSize: '16px',
                    color: '#27ae60'
                  }}>
                    ✓
                  </span>
                  <span style={{
                    textDecoration: subTask.completed ? 'line-through' : 'none'
                  }}>
                    {subTask.title}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
    </motion.div>
  );
};

// 历史页面组件
const HistoryPage = () => {
  const { history, deleteTask, setHistory } = useTasks();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  
  // 使用useEffect来添加滚动条样式，确保只在组件挂载时执行一次
  useEffect(() => {
    // 添加滚动条样式
    const addScrollbarStyles = () => {
      if (typeof document === 'undefined') return;
      
      let styleElement = document.getElementById('history-page-styles');
      if (!styleElement) {
        styleElement = document.createElement('style');
        styleElement.id = 'history-page-styles';
        document.head.appendChild(styleElement);
      }
      
      styleElement.textContent = `
        .history-page {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
        }
        
        .history-page::-webkit-scrollbar {
          width: 8px;
        }
        .history-page::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.05);
          border-radius: 4px;
        }
        .history-page::-webkit-scrollbar-thumb {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 4px;
        }
        .history-page::-webkit-scrollbar-thumb:hover {
          background: rgba(0, 0, 0, 0.3);
        }
        
        .calendar-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 6px;
          margin-bottom: 8px;
        }
        
        .calendar-weekday-header {
          text-align: center;
          font-weight: 600;
          color: #7f8c8d;
          padding: 8px 0;
          font-size: 14px;
        }
        
        .calendar-day {
          aspect-ratio: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          transition: all 0.2s ease;
          position: relative;
          font-size: 15px;
          min-height: 40px;
          padding: 4px;
          overflow: hidden;
        }
        
        .calendar-day.current-month {
          color: #2c3e50;
          font-weight: 500;
        }
        
        .calendar-day.other-month {
          color: #bdc3c7;
          font-weight: 300;
        }
        
        .calendar-day.has-task {
          position: relative;
        }
        
        .calendar-day.has-task {
          position: relative;
        }
        
        .calendar-day-has-task {
          position: absolute;
          top: 2px;
          right: 2px;
          background: rgba(52, 152, 219, 0.9);
          color: white;
          border-radius: 50%;
          width: 16px;
          height: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 9px;
          font-weight: bold;
          z-index: 2;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
        }
        
        .calendar-day.selected {
          transform: scale(0.95);
          box-shadow: 0 0 0 2px rgba(52, 152, 219, 0.3);
        }
        
        .calendar-day:hover {
          background: rgba(255, 255, 255, 0.3);
        }
      `;
    };
    
    addScrollbarStyles();
  }, []); // 空依赖数组确保只在组件挂载时执行一次
  
  // 按日期分组历史任务，用于日历标记
  const tasksByDate = useMemo(() => {
    const grouped = {};
    
    history.forEach(task => {
      const date = new Date(task.completedAt);
      const dateKey = date.toISOString().split('T')[0]; // YYYY-MM-DD 格式
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(task);
    });
    
    return grouped;
  }, [history]);
  
  // 获取选中日期的任务
  const selectedDateTasks = useMemo(() => {
    if (!selectedDate) return [];
    return tasksByDate[selectedDate] || [];
  }, [selectedDate, tasksByDate]);
  
  // 处理月份切换
  const changeMonth = (delta) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(newDate.getMonth() + delta);
      return newDate;
    });
    setSelectedDate(null); // 切换月份时清除选中日期
  };
  
  // 生成日历数据
  const generateCalendar = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    // 获取当月第一天
    const firstDay = new Date(year, month, 1);
    // 获取当月最后一天
    const lastDay = new Date(year, month + 1, 0);
    // 获取当月第一天是星期几 (0 = 星期日, 6 = 星期六)
    const startingDayOfWeek = firstDay.getDay();
    // 获取当月的天数
    const daysInMonth = lastDay.getDate();
    
    // 获取上个月最后几天
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    
    const calendar = [];
    
    // 添加上个月的日期
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const day = prevMonthLastDay - i;
      const date = new Date(year, month - 1, day);
      const dateKey = date.toISOString().split('T')[0];
      const hasTask = tasksByDate[dateKey] && tasksByDate[dateKey].length > 0;
      calendar.push({
        day,
        date,
        dateKey,
        isCurrentMonth: false,
        hasTask,
        taskCount: tasksByDate[dateKey]?.length || 0
      });
    }
    
    // 添加当月的日期
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(year, month, i);
      const dateKey = date.toISOString().split('T')[0];
      const hasTask = tasksByDate[dateKey] && tasksByDate[dateKey].length > 0;
      calendar.push({
        day: i,
        date,
        dateKey,
        isCurrentMonth: true,
        hasTask,
        taskCount: tasksByDate[dateKey]?.length || 0
      });
    }
    
    // 添加下个月的日期，补全到42个格子（6行7列）
    const remainingDays = 42 - calendar.length;
    for (let i = 1; i <= remainingDays; i++) {
      const date = new Date(year, month + 1, i);
      const dateKey = date.toISOString().split('T')[0];
      const hasTask = tasksByDate[dateKey] && tasksByDate[dateKey].length > 0;
      calendar.push({
        day: i,
        date,
        dateKey,
        isCurrentMonth: false,
        hasTask,
        taskCount: tasksByDate[dateKey]?.length || 0
      });
    }
    
    return calendar;
  };
  
  // 获取月份名称
  const getMonthName = () => {
    const options = { year: 'numeric', month: 'long' };
    return currentDate.toLocaleDateString('zh-CN', options);
  };
  
  // 处理日期选择
  const handleDateClick = (dateKey) => {
    setSelectedDate(prev => prev === dateKey ? null : dateKey);
  };
  
  // 处理删除历史任务
  const handleDeleteHistory = (taskId) => {
    if (window.confirm('确定要删除这条历史记录吗？')) {
      const updatedHistory = history.filter(task => task.id !== taskId);
      setHistory(updatedHistory);
      // 如果删除的是选中日期的最后一个任务，清除选中状态
      const taskDate = history.find(t => t.id === taskId)?.completedAt.split('T')[0];
      if (taskDate === selectedDate && updatedHistory.filter(t => t.completedAt.startsWith(selectedDate)).length === 0) {
        setSelectedDate(null);
      }
    }
  };
  
  // 处理清空所有历史的功能已移除
  
  return (
    <div className="history-page" style={{
      padding: '20px',
      maxWidth: '800px',
      margin: '0 auto'
    }}>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          marginBottom: '30px',
          textAlign: 'center'
        }}
      >
        <h1 style={{
          margin: '0 0 10px 0',
          fontSize: '32px',
          fontWeight: 'bold',
          color: '#2c3e50'
        }}>
          历史记录
        </h1>
        <p style={{
          margin: 0,
          color: '#7f8c8d',
          fontSize: '16px'
        }}>
          已完成的任务 ({history.length})
        </p>

      </motion.div>
      
      {history.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{
            textAlign: 'center',
            padding: '60px 20px',
            color: '#95a5a6',
            background: 'rgba(255, 255, 255, 0.6)',
            borderRadius: '12px',
            backdropFilter: 'blur(10px)'
          }}
        >
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎉</div>
          <h2 style={{ margin: '0 0 8px 0', fontSize: '24px', fontWeight: 'normal' }}>
            暂无历史记录
          </h2>
          <p style={{ margin: 0 }}>完成任务后，它们会自动显示在这里</p>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          {/* 日历导航栏 */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
            background: 'rgba(255, 255, 255, 0.45)',
            borderRadius: '12px',
            padding: '12px 16px',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.9)',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
          }}>
            <button
              onClick={() => changeMonth(-1)}
              style={{
                background: 'rgba(255, 255, 255, 0.7)',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 12px',
                cursor: 'pointer',
                fontSize: '16px',
                fontWeight: 'bold',
                color: '#2c3e50',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.9)';
                e.target.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.7)';
                e.target.style.transform = 'scale(1)';
              }}
            >
              ‹
            </button>
            
            <h2 style={{
              margin: 0,
              fontSize: '20px',
              fontWeight: '600',
              color: '#2c3e50'
            }}>
              {getMonthName()}
            </h2>
            
            <button
              onClick={() => changeMonth(1)}
              style={{
                background: 'rgba(255, 255, 255, 0.7)',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 12px',
                cursor: 'pointer',
                fontSize: '16px',
                fontWeight: 'bold',
                color: '#2c3e50',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.9)';
                e.target.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.7)';
                e.target.style.transform = 'scale(1)';
              }}
            >
              ›
            </button>
          </div>
          
          {/* 日历网格 */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.45)',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '24px',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.9)',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(255, 255, 255, 0.2)'
          }}>
            {/* 星期标题 */}
            <div className="calendar-grid">
              {['日', '一', '二', '三', '四', '五', '六'].map(day => (
                <div key={day} className="calendar-weekday-header">
                  {day}
                </div>
              ))}
            </div>
            
            {/* 日期网格 */}
            <div className="calendar-grid">
              {generateCalendar().map((day, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.01 }}
                  className={`calendar-day ${day.isCurrentMonth ? 'current-month' : 'other-month'} ${selectedDate === day.dateKey ? 'selected' : ''}`}
                  onClick={() => day.hasTask && handleDateClick(day.dateKey)}
                  style={{
                    background: day.hasTask ? (selectedDate === day.dateKey ? 'rgba(52, 152, 219, 0.2)' : 'rgba(255, 255, 255, 0.2)') : 'transparent',
                    border: selectedDate === day.dateKey ? '2px solid rgba(52, 152, 219, 0.6)' : 'none',
                    cursor: day.hasTask ? 'pointer' : 'default'
                  }}
                  whileHover={day.hasTask ? {
                    scale: 1.05,
                    backgroundColor: 'rgba(52, 152, 219, 0.1)'
                  } : {}}
                >
                  <span style={{ fontSize: '15px', fontWeight: '500' }}>{day.day}</span>
                  {day.hasTask && (
                    <span className="calendar-day-has-task">{day.taskCount}</span>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
          
          {/* 任务详情弹窗 - 液态玻璃设计 */}
          {selectedDate && selectedDateTasks.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000,
                backdropFilter: 'blur(20px)',
                transition: 'background-color 0.3s ease'
              }}
              onClick={() => setSelectedDate(null)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', damping: 15, stiffness: 300 }}
                style={{
                  // 液态玻璃效果
                  backgroundColor: 'rgba(255, 255, 255, 0.7)',
                  borderRadius: '20px',
                  padding: '28px',
                  maxWidth: '500px',
                  width: '90%',
                  maxHeight: '80vh',
                  overflowY: 'auto',
                  boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15), 0 0 0 1px rgba(255, 255, 255, 0.05)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  position: 'relative',
                  // 液态效果增强
                  backgroundImage: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
                  transition: 'all 0.3s ease',
                  // iOS风格的深度感
                  transform: 'perspective(1000px) rotateX(0deg)',
                  perspective: '1000px'
                }}
                onClick={e => e.stopPropagation()}
              >
                <div style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: '20px',
                  paddingBottom: '16px',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.3)',
                  position: 'relative'
                }}>
                  <h3 style={{
                    fontSize: '20px',
                    fontWeight: '600',
                    color: '#1e293b',
                    margin: 0,
                    textAlign: 'center',
                    textShadow: '0 1px 2px rgba(255, 255, 255, 0.5)'
                  }}>
                    {selectedDateTasks[0].completedAt ? new Date(selectedDateTasks[0].completedAt).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }) : ''} 完成的任务
                  </h3>
                </div>
                <div style={{
                  marginBottom: '20px', 
                  fontSize: '14px', 
                  color: '#334155',
                  textAlign: 'center',
                  fontWeight: '500',
                  padding: '10px 16px',
                  backgroundColor: 'rgba(255, 255, 255, 0.3)',
                  borderRadius: '12px',
                  backdropFilter: 'blur(5px)',
                  border: '1px solid rgba(255, 255, 255, 0.4)',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)'
                }}>
                  总共 {selectedDateTasks.length} 个任务
                </div>
                <div style={{
                  maxHeight: 'calc(80vh - 140px)', 
                  overflowY: 'auto',
                  padding: '8px 0',
                  // 隐藏滚动条但保留滚动功能
                  scrollbarWidth: 'none', // Firefox
                  msOverflowStyle: 'none', // IE 和 Edge
                }}>
                  {/* 为了在WebKit浏览器中隐藏滚动条，我们需要一个额外的包装 */}
                  <div style={{
                    width: '100%',
                    // 通过超出内容区域和隐藏溢出的方式来隐藏WebKit浏览器的滚动条
                  }}>
                    {selectedDateTasks.map(task => (
                      <HistoryTaskCard
                        key={task.id}
                        task={task}
                        onDelete={handleDeleteHistory}
                        glassMorphism={true}
                      />
                    ))}
                  </div>
                </div>
                {/* 添加一个全局样式来隐藏WebKit浏览器的滚动条 */}
                <style jsx global>{`
                  /* 隐藏WebKit浏览器的滚动条 */
                  ::-webkit-scrollbar {
                    display: none;
                  }
                  /* 确保内容仍然可以滚动 */
                  -webkit-scrollbar {
                    display: none;
                  }
                `}</style>
              </motion.div>
            </motion.div>
          )}
        </motion.div>
      )}
      
      {/* 滚动条样式已通过useEffect添加 */}
    </div>
  );
};

export default HistoryPage;