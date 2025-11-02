import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * 流动液体背景组件
 * 使用shadcn设计系统原则实现流畅的流体动力学效果
 * 增强颜色过渡动画支持
 */
const FluidBackground = ({ priority = 'medium', intensity = 1, className = '', isTransitioning = false }) => {
  // 根据优先级确定颜色 - 提前定义以避免初始化时调用问题
  const getColorByPriority = (level) => {
    const colors = {
      high: {
        primary: 'rgba(245, 100, 125, 0.35)',
        secondary: 'rgba(245, 125, 145, 0.25)',
        tertiary: 'rgba(245, 150, 170, 0.15)'
      },
      medium: {
        primary: 'rgba(110, 165, 220, 0.35)',
        secondary: 'rgba(130, 180, 235, 0.25)',
        tertiary: 'rgba(150, 195, 245, 0.15)'
      },
      low: {
        primary: 'rgba(100, 185, 150, 0.35)',
        secondary: 'rgba(120, 200, 170, 0.25)',
        tertiary: 'rgba(140, 215, 190, 0.15)'
      },
      urgent: {
        primary: 'rgba(180, 100, 220, 0.35)', // 紫色
        secondary: 'rgba(195, 120, 235, 0.25)',
        tertiary: 'rgba(210, 140, 245, 0.15)'
      }
    };
    return colors[level] || colors.medium;
  };

  // 生成唯一ID以确保动画的独特性
  const id = useRef(`fluid-${Math.random().toString(36).substr(2, 9)}`);
  
  // 颜色过渡状态管理
  const [currentColors, setCurrentColors] = useState(() => getColorByPriority(priority));
  const [previousColors, setPreviousColors] = useState(() => getColorByPriority(priority));

  // 处理颜色过渡
  useEffect(() => {
    if (isTransitioning) {
      // 开始过渡时保存当前颜色
      setPreviousColors(currentColors);
    } else {
      // 过渡结束时更新颜色
      const newColors = getColorByPriority(priority);
      setCurrentColors(newColors);
    }
  }, [priority, isTransitioning]); // 移除currentColors依赖以避免无限循环

  const colors = isTransitioning ? previousColors : currentColors;
  
  // 流体动画变体
  const fluidVariants = {
    primary: {
      animate: {
        opacity: [0.2 * intensity, 0.4 * intensity, 0.35 * intensity, 0.25 * intensity, 0.2 * intensity],
        scale: [0.95, 1.02, 1.0, 0.98, 0.95],
        x: [0, -2, 1, 3, 0],
        y: [0, -3, 2, -1, 0],
        rotate: [0, -1, 0.5, 1, 0],
        filter: ['blur(0.5px)', 'blur(0.3px)', 'blur(0.4px)', 'blur(0.6px)', 'blur(0.5px)']
      },
      transition: {
        duration: 15 * (1 + 0.1 * (priority === 'high' ? 0 : priority === 'medium' ? 1 : priority === 'low' ? 2 : 3)),
        ease: "easeInOut",
        repeat: Infinity,
        repeatType: "reverse"
      }
    },
    secondary: {
      animate: {
        opacity: [0.15 * intensity, 0.25 * intensity, 0.2 * intensity, 0.22 * intensity, 0.18 * intensity, 0.15 * intensity],
        scale: [0.9, 0.96, 0.93, 0.98, 0.95, 0.9],
        x: [0, 3, -2, -4, 2, 0],
        y: [0, 2, -4, 1, 3, 0],
        rotate: [0, 1.5, -0.8, 1, -1.2, 0],
        filter: ['blur(1px)', 'blur(0.7px)', 'blur(0.9px)', 'blur(0.6px)', 'blur(0.8px)', 'blur(1px)']
      },
      transition: {
        duration: 18 * (1 + 0.1 * (priority === 'high' ? 0 : priority === 'medium' ? 1 : priority === 'low' ? 2 : 3)),
        ease: "easeInOut",
        repeat: Infinity,
        repeatType: "reverse",
        delay: 1 + (priority === 'low' ? 0.5 : priority === 'medium' ? 0.2 : priority === 'urgent' ? 0.7 : 0)
      }
    },
    tertiary: {
      animate: {
        opacity: [0.1 * intensity, 0.18 * intensity, 0.14 * intensity, 0.16 * intensity, 0.1 * intensity],
        scale: [0.85, 0.92, 0.88, 0.94, 0.85],
        x: [0, -4, 3, 2, 0],
        y: [0, -3, 4, -5, 0],
        rotate: [0, -2, 1.5, -1, 0],
        filter: ['blur(1.5px)', 'blur(1.2px)', 'blur(1.4px)', 'blur(1.1px)', 'blur(1.5px)']
      },
      transition: {
        duration: 20 * (1 + 0.1 * (priority === 'high' ? 0 : priority === 'medium' ? 1 : priority === 'low' ? 2 : 3)),
        ease: "easeInOut",
        repeat: Infinity,
        repeatType: "reverse",
        delay: 2 + (priority === 'low' ? 0.5 : priority === 'medium' ? 0.2 : priority === 'urgent' ? 0.7 : 0)
      }
    }
  };

  return (
    <div className={`fluid-background-container ${className}`} style={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 0 }}>
      <svg 
        className="fluid-svg"
        viewBox="0 0 100 100" 
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '400%',
          height: '400%'
        }}
      >
        {/* 主流体形状 - 使用Cubic贝塞尔曲线创建有机形状，增强颜色过渡动画 */}
        <motion.path 
          id={`${id.current}-primary`}
          className="fluid-shape primary"
          d="M20,50 C30,20 70,20 80,50 C90,65 85,85 70,90 C55,95 45,95 30,90 C15,85 10,65 20,50 Z"
          fill={colors.primary}
          variants={fluidVariants.primary}
          animate="animate"
          style={{ transformOrigin: '50% 50%' }}
          transition={{
            fill: { duration: 0.8, ease: "easeInOut" }
          }}
        />
        
        {/* 次级流体形状 - 提供层次感，增强颜色过渡动画 */}
        <motion.path 
          id={`${id.current}-secondary`}
          className="fluid-shape secondary"
          d="M30,40 C40,25 60,25 70,40 C80,55 75,75 60,80 C45,85 35,85 20,80 C5,75 0,55 10,40 Z"
          fill={colors.secondary}
          variants={fluidVariants.secondary}
          animate="animate"
          style={{ transformOrigin: '50% 50%' }}
          transition={{
            fill: { duration: 0.8, ease: "easeInOut", delay: 0.1 }
          }}
        />
        
        {/* 流动脉络 - 增加细节和自然感，增强颜色过渡动画 */}
        <motion.path 
          id={`${id.current}-tertiary`}
          className="fluid-shape tertiary"
          d="M35,45 C45,30 55,30 65,45 C75,60 70,70 55,75 C40,80 30,80 15,75 C0,70 -5,60 5,45 Z"
          fill={colors.tertiary}
          variants={fluidVariants.tertiary}
          animate="animate"
          style={{ transformOrigin: '50% 50%' }}
          transition={{
            fill: { duration: 0.8, ease: "easeInOut", delay: 0.2 }
          }}
        />
      </svg>
    </div>
  );
};

export default FluidBackground;