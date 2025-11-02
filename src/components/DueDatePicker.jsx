import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';

const DueDatePicker = ({ dueDate, onChange, isDarkMode = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(dueDate ? new Date(dueDate) : null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const pickerRef = useRef(null);

  // 点击外部关闭选择器
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 简化弹窗位置逻辑
  const handleToggle = (e) => {
    e.stopPropagation();
    setIsOpen(!isOpen);
  };

  // 获取月份天数
  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  // 获取月份第一天是星期几
  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  // 格式化日期显示
  const formatDateDisplay = (date) => {
    if (!date) return '设置截止时间';
    
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const targetDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diffTime = targetDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return '今天';
    if (diffDays === 1) return '明天';
    if (diffDays === -1) return '昨天';
    if (diffDays > 0 && diffDays <= 7) return `${diffDays}天后`;
    if (diffDays < 0) return `已过期${Math.abs(diffDays)}天`;
    
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
  };

  // 获取剩余天数颜色和样式
  const getDaysRemainingStyle = (date) => {
    if (!date) return {};
    
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const targetDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diffTime = targetDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { color: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)' }; // 红色 - 已过期
    if (diffDays === 0) return { color: '#f59e0b', backgroundColor: 'rgba(245, 158, 11, 0.1)' }; // 橙色 - 今天
    if (diffDays === 1) return { color: '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.1)' }; // 蓝色 - 明天
    if (diffDays <= 3) return { color: '#8b5cf6', backgroundColor: 'rgba(139, 92, 246, 0.1)' }; // 紫色 - 3天内
    return { color: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)' }; // 绿色 - 充足时间
  };

  // 生成日历天数
  const generateCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentMonth);
    const firstDay = getFirstDayOfMonth(currentMonth);
    const days = [];

    // 空白天数
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }

    // 月份天数
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day));
    }

    return days;
  };

  // 处理日期选择
  const handleDateSelect = (date) => {
    setSelectedDate(date);
    onChange(date);
    setIsOpen(false);
  };

  // 清除日期
  const handleClear = () => {
    setSelectedDate(null);
    onChange(null);
    setIsOpen(false);
  };

  // 快速设置常用日期
  const quickSetDate = (daysFromNow) => {
    const newDate = new Date();
    newDate.setDate(newDate.getDate() + daysFromNow);
    setSelectedDate(newDate);
    onChange(newDate);
    setIsOpen(false);
  };

  const daysStyle = selectedDate ? getDaysRemainingStyle(selectedDate) : {};

  // 获取剩余天数，用于在按钮内显示
  const getRemainingDays = (date) => {
    if (!date) return null;
    
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const targetDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diffTime = targetDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return '今';
    if (diffDays === 1) return '1';
    if (diffDays === -1) return '-1';
    if (diffDays > 0 && diffDays <= 7) return `${diffDays}`;
    if (diffDays < 0) return `${diffDays}`;
    
    return null; // 超过7天不显示数字
  };

  return (
    <>
      {/* 触发器按钮 - 改为与附近按钮匹配的圆形样式 */}
      <motion.button
        className="task-action-button due-date-button"
        onClick={handleToggle}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        style={{
          position: 'relative',
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          border: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          fontSize: '12px',
          fontWeight: 'bold',
          color: selectedDate && getRemainingDays(selectedDate) ? '#ffffff' : 'rgba(51, 51, 51, 0.85)',
          backgroundColor: selectedDate 
            ? (daysStyle.backgroundColor === 'rgba(239, 68, 68, 0.1)' 
              ? 'rgba(239, 68, 68, 0.8)' 
              : daysStyle.backgroundColor.replace('0.1', '0.7'))
            : 'rgba(255, 255, 255, 0.2)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          overflow: 'hidden',
          flexShrink: 0,
          boxSizing: 'border-box',
          boxShadow: selectedDate 
            ? `inset 0 1px 2px rgba(255, 255, 255, 0.3), 0 2px 8px ${daysStyle.color}40` 
            : 'inset 0 1px 2px rgba(255, 255, 255, 0.2), 0 2px 8px rgba(0, 0, 0, 0.1)'
        }}
        title={formatDateDisplay(selectedDate)}
      >
        {/* 背景光晕效果 */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: '60%',
          height: '60%',
          background: 'rgba(255, 255, 255, 0.2)',
          borderRadius: '50%',
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none'
        }} />
        
        {/* 显示剩余天数或日历图标 */}
        {selectedDate && getRemainingDays(selectedDate) ? (
          <span style={{ position: 'relative', zIndex: 1 }}>
            {getRemainingDays(selectedDate)}
          </span>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ position: 'relative', zIndex: 1 }}>
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
        )}
      </motion.button>

      {/* 使用Portal将模态对话框渲染到body层级 */}
      {isOpen && createPortal(
        <AnimatePresence>
          {/* 遮罩层 */}
          <motion.div
            key="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              backdropFilter: 'blur(5px)',
              zIndex: 9999
            }}
            onClick={handleToggle}
          />
          
          {/* 对话框内容 */}
          <motion.div
            key="modal-content"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            style={{
              position: 'fixed',
              inset: 0, // 使用inset替代top/left/right/bottom
              margin: 'auto', // 自动边距实现居中
              width: 'fit-content',
              minWidth: '320px', // 设置最小宽度
              height: 'fit-content',
              maxWidth: '90vw',
              maxHeight: '80vh',
              backgroundColor: isDarkMode ? 'rgba(30, 30, 30, 0.95)' : 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(20px)',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)',
              zIndex: 10000,
              overflowY: 'auto',
              border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
              boxSizing: 'border-box'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* 标题栏 */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: isDarkMode ? '#ffffff' : '#333333' }}>
                选择截止日期
              </h3>
              <button
                onClick={handleToggle}
                style={{
                  backgroundColor: 'transparent',
                  border: 'none',
                  fontSize: '20px',
                  cursor: 'pointer',
                  color: isDarkMode ? '#999' : '#666',
                  padding: '4px',
                  borderRadius: '50%',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = 'transparent';
                }}
              >
                ×
              </button>
            </div>

            {/* 快速设置按钮 */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
              <button
                onClick={() => quickSetDate(0)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: 'rgba(245, 158, 11, 0.1)',
                  color: '#f59e0b',
                  fontSize: '11px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                今天
              </button>
              <button
                onClick={() => quickSetDate(1)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: 'rgba(59, 130, 246, 0.1)',
                  color: '#3b82f6',
                  fontSize: '11px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                明天
              </button>
              <button
                onClick={() => quickSetDate(3)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: 'rgba(139, 92, 246, 0.1)',
                  color: '#8b5cf6',
                  fontSize: '11px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                3天后
              </button>
              <button
                onClick={() => quickSetDate(7)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  color: '#10b981',
                  fontSize: '11px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                下周
              </button>
            </div>

            {/* 月份导航 */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                style={{
                  padding: '4px 8px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: isDarkMode ? '#ffffff' : '#666666',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                ‹
              </button>
              <span style={{ fontSize: '14px', fontWeight: '500', color: isDarkMode ? '#ffffff' : '#333333' }}>
                {currentMonth.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' })}
              </span>
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                style={{
                  padding: '4px 8px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: isDarkMode ? '#ffffff' : '#666666',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                ›
              </button>
            </div>

            {/* 星期标题 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', marginBottom: '8px' }}>
              {['日', '一', '二', '三', '四', '五', '六'].map(day => (
                <div key={day} style={{ textAlign: 'center', fontSize: '10px', color: isDarkMode ? '#888888' : '#999999', fontWeight: '500' }}>
                  {day}
                </div>
              ))}
            </div>

            {/* 日历天数 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
              {generateCalendarDays().map((date, index) => {
                if (!date) {
                  return <div key={index} />;
                }

                const isSelected = selectedDate && 
                  date.getDate() === selectedDate.getDate() &&
                  date.getMonth() === selectedDate.getMonth() &&
                  date.getFullYear() === selectedDate.getFullYear();

                const isToday = 
                  date.getDate() === new Date().getDate() &&
                  date.getMonth() === new Date().getMonth() &&
                  date.getFullYear() === new Date().getFullYear();

                const daysStyle = getDaysRemainingStyle(date);

                return (
                  <button
                    key={index}
                    onClick={() => handleDateSelect(date)}
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      border: isSelected ? '2px solid #3b82f6' : (isToday ? '1px solid #3b82f6' : 'none'),
                      backgroundColor: isSelected ? '#3b82f6' : (isToday ? 'rgba(59, 130, 246, 0.1)' : 'transparent'),
                      color: isSelected ? '#ffffff' : (isToday ? '#3b82f6' : (isDarkMode ? '#ffffff' : '#333333')),
                      fontSize: '12px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>

            {/* 清除按钮 */}
            {selectedDate && (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '12px', paddingTop: '12px', borderTop: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}` }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClear();
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    color: '#ef4444',
                    fontSize: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  清除截止时间
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};

export default DueDatePicker;