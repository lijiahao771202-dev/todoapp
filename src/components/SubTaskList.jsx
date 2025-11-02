import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTasks } from '../context/TaskContext';
import { useSoundEffects } from '../hooks/useSoundEffects';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// 可拖拽的子任务组件
const DraggableSubTask = ({ 
  task, 
  taskLevel, 
  parentId, 
  isExpanded, 
  isEditing, 
  tasks, 
  expandedTasks, 
  setExpandedTasks, 
  editingIds, 
  setEditingIds, 
  editValues, 
  setEditValues, 
  addingAfterId, 
  setAddingAfterId, 
  newTaskValue, 
  setNewTaskValue, 
  newTaskInputRef, 
  onToggleComplete, 
  addTask, 
  updateTask, 
  deleteTask, 
  toggleTaskComplete, 
  reorderTasks, 
  playAddSound, 
  playCompleteSound, 
  playDeleteSound, 
  playClickSound,
  setHoveredTaskId 
}) => {
  const hasSubTasks = task.subTasks && task.subTasks.length > 0;
  const paddingLeft = taskLevel * 20;
  
  // 使用@dnd-kit实现拖拽功能
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: isEditing // 编辑时不可拖拽
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    backgroundColor: 'transparent',
    border: 'none',
    cursor: isDragging ? 'grabbing' : 'grab'
  };

  // 切换任务展开状态
  const toggleExpand = (taskId) => {
    const newExpanded = new Set(expandedTasks);
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId);
    } else {
      newExpanded.add(taskId);
    }
    setExpandedTasks(newExpanded);
    playClickSound();
  };
  
  // 开始编辑任务
  const startEditing = (taskId, currentTitle) => {
    const newEditing = new Set(editingIds);
    newEditing.add(taskId);
    setEditingIds(newEditing);
    setEditValues(prev => ({ ...prev, [taskId]: currentTitle }));
    playClickSound();
  };
  
  // 保存编辑
  const saveEditing = (taskId) => {
    const value = editValues[taskId];
    if (value && value.trim()) {
      updateTask(taskId, { title: value.trim() });
    }
    const newEditing = new Set(editingIds);
    newEditing.delete(taskId);
    setEditingIds(newEditing);
    playClickSound();
  };
  
  // 开始添加新任务
  const startAddingTask = (afterTaskId) => {
    setAddingAfterId(afterTaskId);
    setNewTaskValue('');
    playClickSound();
  };
  
  // 添加新任务
  const handleAddNewTask = (afterTaskId) => {
    if (newTaskValue.trim()) {
      addTask(newTaskValue.trim(), parentId);
      playAddSound();
    }
    setAddingAfterId(null);
    setNewTaskValue('');
  };
  
  // 处理新任务输入框的失焦事件
  const handleNewTaskBlur = () => {
    if (!newTaskValue.trim()) {
      setAddingAfterId(null);
    }
  };
  
  // 处理新任务输入框的键盘事件
  const handleNewTaskKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation(); // 阻止事件冒泡，避免触发父元素的选定行为
      handleAddNewTask(addingAfterId);
    } else if (e.key === 'Escape') {
      e.stopPropagation(); // 阻止事件冒泡
      setAddingAfterId(null);
    }
  };
  
  return (
    <div 
      ref={setNodeRef}
      key={`${task.id}-level-${taskLevel}`} 
      className={`subtask-item ${task.completed ? 'completed' : ''} ${isDragging ? 'dragging' : ''}`}
      id={`subtask-${task.id}`}
      data-task-id={`subtask-${task.id}`}
      onMouseEnter={() => setHoveredTaskId(task.id)}
      onMouseLeave={() => setHoveredTaskId(null)}
      style={{
        ...style,
        borderRadius: '8px',
        transition: 'all 0.2s ease',
        minHeight: 'auto',
        height: 'auto',
        paddingLeft: '10px',
        paddingRight: '10px',
        cursor: isDragging ? 'grabbing' : 'grab'
      }}
      {...attributes}
      {...listeners}
    >
      <div className="subtask-header" style={{ paddingLeft: `${paddingLeft}px` }}>
        <button 
          className={`task-checkbox subtask-checkbox ${task.completed ? 'completed' : ''}`}
          onClick={() => {
            // 使用从父组件传递的onToggleComplete函数（如果有）
            if (onToggleComplete) {
              onToggleComplete(task.id);
            } else {
              toggleTaskComplete(task.id);
            }
            playCompleteSound();
          }}
          aria-label={task.completed ? '标记为未完成' : '标记为完成'}
        >
          {task.completed && <span className="check-mark">✓</span>}
        </button>
        
        {isEditing ? (
          <form onSubmit={(e) => {
            e.preventDefault();
            saveEditing(task.id);
          }} className="edit-form subtask-edit-form">
            <input
              type="text"
              value={editValues[task.id] || task.title}
              onChange={(e) => setEditValues(prev => ({ 
                ...prev, 
                [task.id]: e.target.value 
              }))}
              autoFocus
              onBlur={() => saveEditing(task.id)}
              className="edit-input subtask-edit-input"
            />
          </form>
        ) : (
          <span 
            className={`subtask-title ${task.completed ? 'completed' : ''}`}
            onClick={() => startEditing(task.id, task.title)}
            onDoubleClick={() => startEditing(task.id, task.title)}
            style={{
              // 确保空任务也有足够的点击区域
              minHeight: '20px',
              display: 'inline-block',
              minWidth: '30px', // 为双击提供足够的点击区域
              padding: '2px 0' // 增加垂直点击区域
            }}
          >
            {task.title || <span style={{ opacity: 0.5, fontStyle: 'italic' }}>空任务</span>}
          </span>
        )}
        
        <div className="subtask-actions">
          {hasSubTasks && (
            <button 
              onClick={() => toggleExpand(task.id)}
              className="expand-button subtask-expand-button"
              aria-label={isExpanded ? '折叠' : '展开'}
            >
              {isExpanded ? '▼' : '▶'}
            </button>
          )}
          

          
          <button 
            onClick={() => {
              deleteTask(task.id);
              playDeleteSound();
            }}
            className="delete-button subtask-delete-button"
            aria-label="删除"
          >
            ×
          </button>
        </div>
      </div>
      
      {/* 子任务的子任务列表 */}
      {hasSubTasks && isExpanded && (
        <motion.div
          initial={{ opacity: 0, height: 0, overflow: 'hidden' }}
          animate={{ opacity: 1, height: 'auto', overflow: 'visible' }}
          exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
          transition={{ duration: 0.2 }}
          className="subtask-children"
          style={{
            minHeight: 0,
            height: 'auto',
            overflow: isExpanded ? 'visible' : 'hidden'
          }}
        >
          <SubTaskList 
            tasks={task.subTasks || []} 
            parentId={task.id} 
            level={taskLevel + 1}
            onToggleComplete={onToggleComplete}
          />
        </motion.div>
      )}
      
      {/* 在指定任务后添加新任务的输入区域 */}
      {addingAfterId === task.id && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.1 }}
          className="add-new-task-area"
          style={{ marginLeft: `${paddingLeft}px`, paddingBottom: '6px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
            {/* 精确计算标签位置，确保与现有任务标签对齐 */}
            <div style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: 'rgba(200, 200, 200, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: '12px',
              fontSize: '12px',
              color: 'rgba(51, 51, 51, 0.7)',
              flexShrink: 0
            }}>
              {/* 精确计算任务序号 */}
              {(() => {
                const currentIndex = tasks.findIndex(t => t.id === task.id);
                return currentIndex !== -1 ? currentIndex + 2 : 1;
              })()}
            </div>
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                handleAddNewTask(task.id);
              }}
              style={{ flex: 1, margin: 0, padding: 0 }}
            >
              <input
                ref={newTaskInputRef}
                type="text"
                placeholder="输入子任务名称..."
                value={newTaskValue}
                onChange={(e) => setNewTaskValue(e.target.value)}
                onBlur={handleNewTaskBlur}
                onKeyDown={handleNewTaskKeyDown}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: 'none',
                  borderRadius: '8px',
                  backgroundColor: 'transparent',
                  color: 'rgba(51, 51, 51, 0.85)',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </form>
          </div>
        </motion.div>
      )}
    </div>
  );
};

const SubTaskList = ({ tasks, parentId, level = 1, onToggleComplete }) => {
  const [expandedTasks, setExpandedTasks] = useState(new Set());
  const [editingIds, setEditingIds] = useState(new Set());
  const [editValues, setEditValues] = useState({});
  const [addingAfterId, setAddingAfterId] = useState(null); // 记录在哪个任务后添加新任务
  const [newTaskValue, setNewTaskValue] = useState(''); // 新任务的输入值
  const [hoveredTaskId, setHoveredTaskId] = useState(null); // 记录当前悬浮的任务ID
  const newTaskInputRef = useRef(null); // 引用新任务输入框
  
  const { addTask, updateTask, deleteTask, toggleTaskComplete, reorderTasks, addTaskConnection } = useTasks();
  const { playAddSound, playCompleteSound, playDeleteSound, playClickSound } = useSoundEffects();
  
  // 配置传感器 - 用于子任务拖拽
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5
      }
    })
  );

  // 处理子任务拖拽结束
  const handleSubTaskDragEnd = (event) => {
    const { active, over } = event;

    if (!over) return;

    if (active.id !== over.id) {
      // 重要：使用原始tasks数组而不是sortedTasks来查找索引，因为reorderTasks操作的是原始数组
      const oldIndex = tasks.findIndex((task) => task.id === active.id);
      const newIndex = tasks.findIndex((task) => task.id === over.id);
      
      if (oldIndex !== -1 && newIndex !== -1) {
        // 子任务重排序操作已执行
        // 使用reorderTasks函数来处理子任务重排序，传入parentId
        reorderTasks(oldIndex, newIndex, parentId);
      } else {
        // 未找到对应的任务索引，跳过处理
      }
    }
  };
  
  // 当添加状态改变时，自动聚焦到输入框
  useEffect(() => {
    if (addingAfterId !== null && newTaskInputRef.current) {
      setTimeout(() => {
        newTaskInputRef.current.focus();
      }, 50);
    }
  }, [addingAfterId]);

  // 处理子任务连接结束
  const handleSubTaskConnectionEnd = (e, taskId) => {
    e.stopPropagation();
    if (isConnecting && sourceTaskId && sourceTaskId !== `subtask-${taskId}`) {
      // 创建连接，标识为子任务连接
      const isSubTaskConnection = sourceTaskId.startsWith('subtask-') || true; // 目标也是子任务
      
      addTaskConnection(sourceTaskId, `subtask-${taskId}`, 'related', isSubTaskConnection);
      endConnection();
      playClickSound();
    }
  };

  // 简化的键盘事件处理，只保留必要的功能
  useEffect(() => {
    const handleKeyDown = (e) => {
      // 简化条件判断：只要没有输入框聚焦且有悬浮任务时就处理Enter键
      const activeElement = document.activeElement;
      const isInputFocused = activeElement && 
                            (activeElement.tagName?.toLowerCase() === 'input' || 
                             activeElement.tagName?.toLowerCase() === 'textarea' ||
                             activeElement.closest('input, textarea'));
      
      if (e.key === 'Enter' && hoveredTaskId !== null && !isInputFocused) {
        e.preventDefault();
        e.stopPropagation(); // 阻止事件冒泡到其他组件
        // 直接设置状态，在悬浮的任务卡片后添加新子任务
        setAddingAfterId(hoveredTaskId);
        setNewTaskValue('');
        playClickSound();
      }
    };

    // 添加事件监听器
    document.addEventListener('keydown', handleKeyDown);
    
    // 清理函数
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [hoveredTaskId, setAddingAfterId, setNewTaskValue, playClickSound]);
  
  // 切换任务展开状态
  const toggleExpand = (taskId) => {
    const newExpanded = new Set(expandedTasks);
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId);
    } else {
      newExpanded.add(taskId);
    }
    setExpandedTasks(newExpanded);
    playClickSound();
  };
  
  // 开始编辑任务
  const startEditing = (taskId, currentTitle) => {
    const newEditing = new Set(editingIds);
    newEditing.add(taskId);
    setEditingIds(newEditing);
    setEditValues(prev => ({ ...prev, [taskId]: currentTitle }));
    playClickSound();
  };
  
  // 开始添加新任务
  const startAddingTask = (afterTaskId) => {
    setAddingAfterId(afterTaskId);
    setNewTaskValue('');
    playClickSound();
  };
  
  // 添加新任务
  const handleAddNewTask = (afterTaskId) => {
    if (newTaskValue.trim()) {
      addTask(newTaskValue.trim(), parentId);
      playAddSound();
    }
    setAddingAfterId(null);
    setNewTaskValue('');
  };
  
  // 处理新任务输入框的失焦事件
  const handleNewTaskBlur = () => {
    if (!newTaskValue.trim()) {
      setAddingAfterId(null);
    }
  };
  
  // 处理新任务输入框的键盘事件
  const handleNewTaskKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation(); // 阻止事件冒泡，避免触发父元素的选定行为
      handleAddNewTask(addingAfterId);
    } else if (e.key === 'Escape') {
      e.stopPropagation(); // 阻止事件冒泡
      setAddingAfterId(null);
    }
  };
  
  // 保存编辑
  const saveEditing = (taskId) => {
    const value = editValues[taskId];
    if (value && value.trim()) {
      updateTask(taskId, { title: value.trim() });
    }
    const newEditing = new Set(editingIds);
    newEditing.delete(taskId);
    setEditingIds(newEditing);
    playClickSound();
  };
  
  // 无需渲染函数，直接使用DraggableSubTask组件
  
  // 对任务进行排序：未完成的任务在前面，已完成的任务在后面
  // 保持相同状态任务的相对顺序（稳定排序）
  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.completed && !b.completed) return 1; // a已完成，b未完成，a排在后面
    if (!a.completed && b.completed) return -1; // a未完成，b已完成，a排在前面
    return 0; // 状态相同，保持原有顺序
  });

  return (
    <div className="subtask-list" style={{ minHeight: 'auto', height: 'auto' }}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleSubTaskDragEnd}
      >
        <SortableContext
          items={sortedTasks.map(task => task.id)}
          strategy={verticalListSortingStrategy}
        >
          {sortedTasks.map((task) => (
            <DraggableSubTask
              key={`${task.id}-level-${level}`}
              task={task}
              taskLevel={level}
              parentId={parentId}
              isExpanded={expandedTasks.has(task.id)}
              isEditing={editingIds.has(task.id)}
              tasks={sortedTasks} // 传递排序后的任务列表
              expandedTasks={expandedTasks}
              setExpandedTasks={setExpandedTasks}
              editingIds={editingIds}
              setEditingIds={setEditingIds}
              editValues={editValues}
              setEditValues={setEditValues}
              addingAfterId={addingAfterId}
              setAddingAfterId={setAddingAfterId}
              newTaskValue={newTaskValue}
              setNewTaskValue={setNewTaskValue}
              newTaskInputRef={newTaskInputRef}
              onToggleComplete={onToggleComplete}
              addTask={addTask}
              updateTask={updateTask}
              deleteTask={deleteTask}
              toggleTaskComplete={toggleTaskComplete}
              reorderTasks={reorderTasks}
              playAddSound={playAddSound}
              playCompleteSound={playCompleteSound}
              playDeleteSound={playDeleteSound}
              playClickSound={playClickSound}
              setHoveredTaskId={setHoveredTaskId}
            />
          ))}
        </SortableContext>
      </DndContext>
      
      {/* 当没有子任务时显示的添加区域 */}
      {tasks.length === 0 && (
        <div 
          className="add-first-subtask-area"
          onClick={(e) => {
            e.stopPropagation();
            playClickSound();
            // 直接添加空任务并自动进入编辑状态
            const newSubTask = addTask('', parentId);
            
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
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '16px 0 8px 20px',
            cursor: 'pointer',
            width: '100%',
            boxSizing: 'border-box',
            color: 'rgba(51, 51, 51, 0.5)',
            fontSize: '14px',
            fontStyle: 'italic'
          }}
        >
          + 点击添加子任务
        </div>
      )}
    </div>
  );
};

export default SubTaskList;