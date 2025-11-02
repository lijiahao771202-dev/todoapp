import { useState, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  horizontalListSortingStrategy
} from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import TaskCard from './TaskCard';
import { useTasks } from '../context/TaskContext';

// 可排序的任务卡片组件
const SortableTaskCard = ({ task, onToggleComplete, index }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    cursor: isDragging ? 'grabbing' : 'grab'
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TaskCard
        task={task}
        onToggleComplete={onToggleComplete}
        index={index}
      />
    </div>
  );
};

// 任务列表组件
const TaskList = ({ onToggleComplete }) => {
  const { tasks, getMainTasks, setTasks, reorderTasks } = useTasks();
  const [currentPage, setCurrentPage] = useState(0);// 获取主任务列表（不包含子任务）
  const mainTasks = getMainTasks();

  // 配置传感器 - 仅保留鼠标拖动，移除键盘拖动功能
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8
      }
    })
  );

  // 根据屏幕宽度动态调整每页显示的任务数量
  const getTasksPerPage = () => {
    if (window.innerWidth < 640) return 1;
    if (window.innerWidth < 1024) return 2;
    return 3; // 大屏幕显示3个任务
  };

  const tasksPerPage = getTasksPerPage();
  const totalPages = Math.max(1, Math.ceil(mainTasks.length / tasksPerPage));

  // 处理拖拽结束
  const handleDragEnd = (event) => {
    // 拖拽结束事件处理
    
    const { active, over } = event;
    // 处理拖拽逻辑

    if (!over) {
      // 没有有效的拖拽目标，取消操作
      return;
    }

    if (active.id !== over.id) {
      const oldIndex = mainTasks.findIndex((task) => task.id === active.id);
      const newIndex = mainTasks.findIndex((task) => task.id === over.id);
      
      // 计算拖拽位置信息

      if (oldIndex !== -1 && newIndex !== -1) {
        // 执行重排序操作
        
        // 使用reorderTasks函数来处理重排序
        reorderTasks(oldIndex, newIndex);
        // 重排序完成
      } else {
        // 索引无效，跳过处理
      }
    } else {
      // 拖拽到相同位置，跳过处理
    }
  };

  // 滑动到指定页面
  const scrollToPage = (pageIndex) => {
    setCurrentPage(pageIndex);
  };

  return (
    <div className="task-list-container">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        {/* 横向滚动容器 */}
        <div 
          className="task-scroll-container"
          style={{
            position: 'relative',
            overflowX: 'auto',
            overflowY: 'hidden',
            WebkitOverflowScrolling: 'touch'
          }}
        >
          {/* 任务卡片水平排列容器 */}
          <div 
            className="task-cards-wrapper"
            style={{
              display: 'flex',
              gap: '20px',
              padding: '20px 0',
              minWidth: 'max-content'
            }}
          >
            <SortableContext
              items={mainTasks.map(task => task.id)}
              strategy={horizontalListSortingStrategy}
            >
              {mainTasks.map((task, index) => (
                <SortableTaskCard
                  key={task.id}
                  task={task}
                  onToggleComplete={onToggleComplete}
                  index={index}
                />
              ))}
            </SortableContext>
          </div>
        </div>
      </DndContext>
      
      {/* 分页指示器 */}
      {totalPages > 1 && (
        <div className="pagination-indicators">
          {Array.from({ length: totalPages }).map((_, index) => (
            <button
              key={index}
              className={`pagination-indicator ${index === currentPage ? 'active' : ''}`}
              onClick={() => scrollToPage(index)}
            />
          ))}
        </div>
      )}
      
      {/* 页面导航按钮 */}
      {totalPages > 1 && (
        <div className="page-navigation">
          <button
            className="nav-button"
            onClick={() => scrollToPage(Math.max(0, currentPage - 1))}
            disabled={currentPage === 0}
          >
            ←
          </button>
          <span className="page-info">
            {currentPage + 1} / {totalPages}
          </span>
          <button
            className="nav-button"
            onClick={() => scrollToPage(Math.min(totalPages - 1, currentPage + 1))}
            disabled={currentPage === totalPages - 1}
          >
            →
          </button>
        </div>
      )}
    </div>
  );
};

export default TaskList;