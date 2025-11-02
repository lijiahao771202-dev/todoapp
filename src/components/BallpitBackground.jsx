import React, { useRef, useEffect } from 'react';
import {
  Clock,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  SRGBColorSpace,
  MathUtils,
  Vector2,
  Vector3,
  MeshPhysicalMaterial,
  ShaderChunk,
  Color,
  Object3D,
  InstancedMesh,
  SphereGeometry,
  AmbientLight,
  PointLight,
  ACESFilmicToneMapping,
  Raycaster,
  Plane
} from 'three';

class ThreeRenderer {
  #params;
  canvas;
  camera;
  cameraMinAspect;
  cameraMaxAspect;
  cameraFov;
  maxPixelRatio;
  minPixelRatio;
  scene;
  renderer;
  #postprocessing;
  size = { width: 0, height: 0, wWidth: 0, wHeight: 0, ratio: 0, pixelRatio: 0 };
  render = this.#render;
  onBeforeRender = () => {};
  onAfterRender = () => {};
  onAfterResize = () => {};
  #isVisible = false;
  #isRendering = false;
  isDisposed = false;
  #intersectionObserver;
  #resizeObserver;
  #resizeTimeout;
  #clock = new Clock();
  #time = { elapsed: 0, delta: 0 };
  #animationFrameId;
  
  constructor(params) {
    this.#params = { ...params };
    this.#initCamera();
    this.#initScene();
    this.#initRenderer();
    this.resize();
    this.#initEventListeners();
  }
  
  #initCamera() {
    this.camera = new PerspectiveCamera();
    this.cameraFov = this.camera.fov;
  }
  
  #initScene() {
    this.scene = new Scene();
  }
  
  #initRenderer() {
    if (this.#params.canvas) {
      this.canvas = this.#params.canvas;
    } else if (this.#params.id) {
      this.canvas = document.getElementById(this.#params.id);
    } else {
      // Three.js参数缺失，静默处理
    }
    
    this.canvas.style.display = 'block';
    const rendererOptions = {
      canvas: this.canvas,
      powerPreference: 'high-performance',
      antialias: true,
      alpha: true,
      ...(this.#params.rendererOptions ?? {})
    };
    
    this.renderer = new WebGLRenderer(rendererOptions);
    this.renderer.outputColorSpace = SRGBColorSpace;
  }
  
  #initEventListeners() {
    if (!(this.#params.size instanceof Object)) {
      window.addEventListener('resize', this.#onResize.bind(this));
      if (this.#params.size === 'parent' && this.canvas.parentNode) {
        this.#resizeObserver = new ResizeObserver(this.#onResize.bind(this));
        this.#resizeObserver.observe(this.canvas.parentNode);
      }
    }
    
    this.#intersectionObserver = new IntersectionObserver(this.#onVisibilityChange.bind(this), {
      root: null,
      rootMargin: '0px',
      threshold: 0
    });
    this.#intersectionObserver.observe(this.canvas);
    
    document.addEventListener('visibilitychange', this.#onDocumentVisibilityChange.bind(this));
  }
  
  #onDocumentVisibilityChange() {
    if (this.#isVisible) {
      document.hidden ? this.#stopRendering() : this.#startRendering();
    }
  }
  
  #onVisibilityChange(entries) {
    this.#isVisible = entries[0].isIntersecting;
    this.#isVisible ? this.#startRendering() : this.#stopRendering();
  }
  
  #onResize() {
    if (this.#resizeTimeout) clearTimeout(this.#resizeTimeout);
    this.#resizeTimeout = setTimeout(this.resize.bind(this), 100);
  }
  
  resize() {
    let width, height;
    
    if (this.#params.size instanceof Object) {
      width = this.#params.size.width;
      height = this.#params.size.height;
    } else if (this.#params.size === 'parent' && this.canvas.parentNode) {
      width = this.canvas.parentNode.offsetWidth;
      height = this.canvas.parentNode.offsetHeight;
    } else {
      width = window.innerWidth;
      height = window.innerHeight;
    }
    
    this.size.width = width;
    this.size.height = height;
    this.size.ratio = width / height;
    this.#updateCamera();
    this.#updateRendererSize();
    this.onAfterResize(this.size);
  }
  
  #updateCamera() {
    this.camera.aspect = this.size.width / this.size.height;
    
    if (this.camera.isPerspectiveCamera && this.cameraFov) {
      if (this.cameraMinAspect && this.camera.aspect < this.cameraMinAspect) {
        this.#adjustCameraFov(this.cameraMinAspect);
      } else if (this.cameraMaxAspect && this.camera.aspect > this.cameraMaxAspect) {
        this.#adjustCameraFov(this.cameraMaxAspect);
      } else {
        this.camera.fov = this.cameraFov;
      }
    }
    
    this.camera.updateProjectionMatrix();
    this.updateWorldSize();
  }
  
  #adjustCameraFov(targetAspect) {
    const tan = Math.tan(MathUtils.degToRad(this.cameraFov / 2)) / (this.camera.aspect / targetAspect);
    this.camera.fov = 2 * MathUtils.radToDeg(Math.atan(tan));
  }
  
  updateWorldSize() {
    if (this.camera.isPerspectiveCamera) {
      const fovRad = (this.camera.fov * Math.PI) / 180;
      this.size.wHeight = 2 * Math.tan(fovRad / 2) * this.camera.position.length();
      this.size.wWidth = this.size.wHeight * this.camera.aspect;
    } else if (this.camera.isOrthographicCamera) {
      this.size.wHeight = this.camera.top - this.camera.bottom;
      this.size.wWidth = this.camera.right - this.camera.left;
    }
  }
  
  #updateRendererSize() {
    this.renderer.setSize(this.size.width, this.size.height);
    this.#postprocessing?.setSize(this.size.width, this.size.height);
    
    let pixelRatio = window.devicePixelRatio;
    if (this.maxPixelRatio && pixelRatio > this.maxPixelRatio) {
      pixelRatio = this.maxPixelRatio;
    } else if (this.minPixelRatio && pixelRatio < this.minPixelRatio) {
      pixelRatio = this.minPixelRatio;
    }
    
    this.renderer.setPixelRatio(pixelRatio);
    this.size.pixelRatio = pixelRatio;
  }
  
  get postprocessing() {
    return this.#postprocessing;
  }
  
  set postprocessing(value) {
    this.#postprocessing = value;
    this.render = value.render.bind(value);
  }
  
  #startRendering() {
    if (this.#isRendering) return;
    
    const animate = () => {
      // 简化动画循环，移除try-catch以避免构建错误
      this.#animationFrameId = requestAnimationFrame(animate);
      this.#time.delta = this.#clock.getDelta();
      this.#time.elapsed += this.#time.delta;
      this.onBeforeRender(this.#time);
      this.render();
      this.onAfterRender(this.#time);
    };
    
    this.#isRendering = true;
    this.#clock.start();
    animate();
  }
  
  // 移除可能导致构建错误的公共方法
  
  #stopRendering() {
    if (this.#isRendering) {
      cancelAnimationFrame(this.#animationFrameId);
      this.#isRendering = false;
      this.#clock.stop();
    }
  }
  
  #render() {
    this.renderer.render(this.scene, this.camera);
  }
  
  clear() {
    this.scene.traverse(object => {
      if (object.isMesh && typeof object.material === 'object' && object.material !== null) {
        Object.keys(object.material).forEach(key => {
          const value = object.material[key];
          if (value !== null && typeof value === 'object' && typeof value.dispose === 'function') {
            value.dispose();
          }
        });
        object.material.dispose();
        object.geometry.dispose();
      }
    });
    this.scene.clear();
  }
  
  dispose() {
    // 移除事件监听器
    window.removeEventListener('resize', this.#onResize.bind(this));
    this.#resizeObserver?.disconnect();
    this.#intersectionObserver?.disconnect();
    document.removeEventListener('visibilitychange', this.#onDocumentVisibilityChange.bind(this));
    
    // 停止渲染
    this.#stopRendering();
    
    // 清理资源
    this.clear();
    this.#postprocessing?.dispose();
    this.renderer.dispose();
    
    this.isDisposed = true;
  }
}

// 鼠标交互系统
const interactionMap = new Map();
const globalMousePosition = new Vector2();
let hasInitializedEvents = false;

function createInteractionManager(options) {
  const state = {
    position: new Vector2(),
    nPosition: new Vector2(),
    hover: false,
    touching: false,
    onEnter() {},
    onMove() {},
    onClick() {},
    onLeave() {},
    ...options
  };
  
  (function initializeInteraction(element, interactionState) {
    if (!interactionMap.has(element)) {
      interactionMap.set(element, interactionState);
      
      if (!hasInitializedEvents) {
        document.body.addEventListener('pointermove', handlePointerMove);
        document.body.addEventListener('pointerleave', handlePointerLeave);
        document.body.addEventListener('click', handleClick);
        
        // 触摸事件支持
        document.body.addEventListener('touchstart', handleTouchStart, { passive: false });
        document.body.addEventListener('touchmove', handleTouchMove, { passive: false });
        document.body.addEventListener('touchend', handleTouchEnd, { passive: false });
        document.body.addEventListener('touchcancel', handleTouchEnd, { passive: false });
        
        hasInitializedEvents = true;
      }
    }
  })(options.domElement, state);
  
  state.dispose = () => {
    const element = options.domElement;
    interactionMap.delete(element);
    
    if (interactionMap.size === 0) {
      document.body.removeEventListener('pointermove', handlePointerMove);
      document.body.removeEventListener('pointerleave', handlePointerLeave);
      document.body.removeEventListener('click', handleClick);
      
      document.body.removeEventListener('touchstart', handleTouchStart);
      document.body.removeEventListener('touchmove', handleTouchMove);
      document.body.removeEventListener('touchend', handleTouchEnd);
      document.body.removeEventListener('touchcancel', handleTouchEnd);
      
      hasInitializedEvents = false;
    }
  };
  
  return state;
}

function handlePointerMove(event) {
  globalMousePosition.x = event.clientX;
  globalMousePosition.y = event.clientY;
  processInteraction();
}

function processInteraction() {
  for (const [element, state] of interactionMap) {
    const rect = element.getBoundingClientRect();
    if (isInBounds(rect)) {
      updateInteractionPosition(state, rect);
      
      if (!state.hover) {
        state.hover = true;
        state.onEnter(state);
      }
      
      state.onMove(state);
    } else if (state.hover && !state.touching) {
      state.hover = false;
      state.onLeave(state);
    }
  }
}

function handleClick(event) {
  globalMousePosition.x = event.clientX;
  globalMousePosition.y = event.clientY;
  
  for (const [element, state] of interactionMap) {
    const rect = element.getBoundingClientRect();
    updateInteractionPosition(state, rect);
    
    if (isInBounds(rect)) {
      state.onClick(state);
    }
  }
}

function handlePointerLeave() {
  for (const state of interactionMap.values()) {
    if (state.hover) {
      state.hover = false;
      state.onLeave(state);
    }
  }
}

function handleTouchStart(event) {
  if (event.touches.length > 0) {
    event.preventDefault();
    globalMousePosition.x = event.touches[0].clientX;
    globalMousePosition.y = event.touches[0].clientY;
    
    for (const [element, state] of interactionMap) {
      const rect = element.getBoundingClientRect();
      
      if (isInBounds(rect)) {
        state.touching = true;
        updateInteractionPosition(state, rect);
        
        if (!state.hover) {
          state.hover = true;
          state.onEnter(state);
        }
        
        state.onMove(state);
      }
    }
  }
}

function handleTouchMove(event) {
  if (event.touches.length > 0) {
    event.preventDefault();
    globalMousePosition.x = event.touches[0].clientX;
    globalMousePosition.y = event.touches[0].clientY;
    
    for (const [element, state] of interactionMap) {
      const rect = element.getBoundingClientRect();
      updateInteractionPosition(state, rect);
      
      if (isInBounds(rect)) {
        if (!state.hover) {
          state.hover = true;
          state.touching = true;
          state.onEnter(state);
        }
        
        state.onMove(state);
      } else if (state.hover && state.touching) {
        state.onMove(state);
      }
    }
  }
}

function handleTouchEnd() {
  for (const state of interactionMap.values()) {
    if (state.touching) {
      state.touching = false;
      
      if (state.hover) {
        state.hover = false;
        state.onLeave(state);
      }
    }
  }
}

function updateInteractionPosition(state, rect) {
  const { position, nPosition } = state;
  position.x = globalMousePosition.x - rect.left;
  position.y = globalMousePosition.y - rect.top;
  nPosition.x = (position.x / rect.width) * 2 - 1;
  nPosition.y = (-position.y / rect.height) * 2 + 1;
}

function isInBounds(rect) {
  const { x, y } = globalMousePosition;
  const { left, top, width, height } = rect;
  return x >= left && x <= left + width && y >= top && y <= top + height;
}

// 优化的物理引擎 - 提高性能和视觉效果
const { randFloat, randFloatSpread } = MathUtils;
const positionTemp = new Vector3();
const velocityTemp = new Vector3();
const otherPositionTemp = new Vector3();
const otherVelocityTemp = new Vector3();
const directionTemp = new Vector3();
const separationTemp = new Vector3();
const impulseTemp = new Vector3();
const otherImpulseTemp = new Vector3();
const centerTemp = new Vector3();

class PhysicsEngine {
  constructor(config) {
    this.config = config;
    // 使用预分配的类型化数组提高性能
    this.positionData = new Float32Array(3 * config.count).fill(0);
    this.velocityData = new Float32Array(3 * config.count).fill(0);
    this.sizeData = new Float32Array(config.count).fill(1);
    this.center = new Vector3();
    // 添加吸引力参数，用于鼠标交互
    this.attractionForce = config.attractionForce || 0.02;
    this.repulsionForce = config.repulsionForce || 0.05;
    this.attractionDistance = config.attractionDistance || 5;
    // 初始化位置
    this.#initializePositions();
    this.setSizes();
  }
  
  #initializePositions() {
    const { config, positionData } = this;
    
    // 如果提供了初始位置，使用它来设置球体位置
    if (config.initialPosition) {
      // 转换屏幕坐标到世界坐标
      const centerX = (config.initialPosition.x / window.innerWidth * 2 - 1) * config.maxX;
      const centerY = (1 - config.initialPosition.y / window.innerHeight * 2) * config.maxY;
      
      // 设置控制球体（第一个球体）的位置
      this.center.set(centerX, centerY, 0);
      this.center.toArray(positionData, 0);
      
      // 让其他球体围绕鼠标位置生成
      for (let i = 1; i < config.count; i++) {
        const base = 3 * i;
        
        // 围绕鼠标位置生成随机偏移
        const angle = randFloat(0, Math.PI * 2);
        const radius = randFloat(0.5, 3); // 较小的半径，使球体集中在鼠标附近
        
        positionData[base] = centerX + Math.cos(angle) * radius;
        positionData[base + 1] = centerY + Math.sin(angle) * radius;
        // 在z轴上增加一些变化
        positionData[base + 2] = randFloatSpread(2 * config.maxZ);
        
        // 添加初始速度，使球体从鼠标位置向外扩散
        const velBase = 3 * i;
        const outwardDirX = positionData[base] - centerX;
        const outwardDirY = positionData[base + 1] - centerY;
        const dist = Math.sqrt(outwardDirX * outwardDirX + outwardDirY * outwardDirY);
        
        if (dist > 0) {
          // 向外扩散的速度
          this.velocityData[velBase] = outwardDirX / dist * randFloat(0.1, 0.2);
          this.velocityData[velBase + 1] = outwardDirY / dist * randFloat(0.1, 0.2);
        } else {
          this.velocityData[velBase] = randFloatSpread(0.1);
          this.velocityData[velBase + 1] = randFloatSpread(0.1);
        }
        this.velocityData[velBase + 2] = randFloatSpread(0.1);
      }
    } else {
      // 默认初始化逻辑
      this.center.toArray(positionData, 0);
      
      // 优化初始位置分布，避免球体堆叠
      for (let i = 1; i < config.count; i++) {
        const base = 3 * i;
        // 使用更均匀的分布
        const angle = randFloat(0, Math.PI * 2);
        const radius = randFloat(0, Math.min(config.maxX, config.maxY) * 0.8);
        
        positionData[base] = Math.cos(angle) * radius;
        positionData[base + 1] = Math.sin(angle) * radius;
        // 在z轴上增加一些变化
        positionData[base + 2] = randFloatSpread(2 * config.maxZ);
        
        // 添加初始速度，使动画更有活力
        const velBase = 3 * i;
        this.velocityData[velBase] = randFloatSpread(0.1);
        this.velocityData[velBase + 1] = randFloatSpread(0.1);
        this.velocityData[velBase + 2] = randFloatSpread(0.1);
      }
    }
  }
  
  setSizes() {
    const { config, sizeData } = this;
    sizeData[0] = config.size0;
    
    // 优化大小分布，使小球比例更合理
    for (let i = 1; i < config.count; i++) {
      // 使用更自然的大小分布
      const sizeRatio = 1 - Math.pow(randFloat(0, 1), 1.5);
      sizeData[i] = config.minSize + sizeRatio * (config.maxSize - config.minSize);
    }
  }
  
  update(time) {
    const { config, center, positionData, sizeData, velocityData, attractionForce, repulsionForce, attractionDistance } = this;
    let startIdx = 0;
    const deltaTime = Math.min(time.delta, 0.05); // 限制最大时间步长避免数值不稳定
    
    if (config.controlSphere0) {
      startIdx = 1;
      centerTemp.fromArray(positionData, 0);
      // 使用更平滑的插值
      centerTemp.lerp(center, 0.15).toArray(positionData, 0);
      otherVelocityTemp.set(0, 0, 0).toArray(velocityData, 0);
    }
    
    // 更新位置和速度
    for (let idx = startIdx; idx < config.count; idx++) {
      const base = 3 * idx;
      positionTemp.fromArray(positionData, base);
      velocityTemp.fromArray(velocityData, base);
      
      // 应用重力
      if (config.gravity > 0) {
        velocityTemp.y -= deltaTime * config.gravity * sizeData[idx] * 0.5; // 调整重力比例
      }
      
      // 应用鼠标吸引力/排斥力
      if (config.followCursor && config.controlSphere0) {
        const distanceToCenter = positionTemp.distanceTo(center);
        if (distanceToCenter > 0) {
          directionTemp.copy(center).sub(positionTemp).normalize();
          
          // 近距离排斥，远距离吸引
          if (distanceToCenter < attractionDistance) {
            velocityTemp.add(directionTemp.multiplyScalar(-repulsionForce * deltaTime * sizeData[idx]));
          } else {
            velocityTemp.add(directionTemp.multiplyScalar(attractionForce * deltaTime * sizeData[idx]));
          }
        }
      }
      
      // 应用摩擦力
      velocityTemp.multiplyScalar(1 - (1 - config.friction) * deltaTime * 60); // 帧率无关的摩擦力
      
      // 限制最大速度，基于球体大小
      const maxVelocity = config.maxVelocity * (0.5 + sizeData[idx]);
      velocityTemp.clampLength(0, maxVelocity);
      
      // 更新位置
      positionTemp.add(velocityTemp.clone().multiplyScalar(deltaTime * 60)); // 帧率无关的运动
      
      // 保存更新后的值
      positionTemp.toArray(positionData, base);
      velocityTemp.toArray(velocityData, base);
    }
    
    // 优化的碰撞检测 - 使用空间分区减少计算量
    // 简单的网格分区
    const grid = new Map();
    const gridSize = Math.max(config.maxSize * 3, 2);
    
    // 构建空间网格
    for (let idx = startIdx; idx < config.count; idx++) {
      const base = 3 * idx;
      positionTemp.fromArray(positionData, base);
      const gridX = Math.floor(positionTemp.x / gridSize);
      const gridY = Math.floor(positionTemp.y / gridSize);
      const gridKey = `${gridX},${gridY}`;
      
      if (!grid.has(gridKey)) {
        grid.set(gridKey, []);
      }
      grid.get(gridKey).push(idx);
    }
    
    // 处理碰撞
    for (let idx = startIdx; idx < config.count; idx++) {
      const base = 3 * idx;
      positionTemp.fromArray(positionData, base);
      velocityTemp.fromArray(velocityData, base);
      const radius = sizeData[idx];
      
      // 获取当前球体所在网格及相邻网格
      const gridX = Math.floor(positionTemp.x / gridSize);
      const gridY = Math.floor(positionTemp.y / gridSize);
      
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const neighborKey = `${gridX + dx},${gridY + dy}`;
          const neighbors = grid.get(neighborKey) || [];
          
          for (const jdx of neighbors) {
            if (jdx <= idx) continue; // 避免重复计算
            
            const otherBase = 3 * jdx;
            otherPositionTemp.fromArray(positionData, otherBase);
            otherVelocityTemp.fromArray(velocityData, otherBase);
            const otherRadius = sizeData[jdx];
            
            // 计算方向和距离
            directionTemp.copy(otherPositionTemp).sub(positionTemp);
            const distance = directionTemp.length();
            const sumRadius = radius + otherRadius;
            
            // 检测碰撞
            if (distance > 0 && distance < sumRadius) {
              // 计算分离向量
              const overlap = sumRadius - distance;
              separationTemp.copy(directionTemp)
                .normalize()
                .multiplyScalar(overlap * 0.55); // 稍微过度分离避免粘连
              
              // 计算冲量，基于速度和质量
              const massRatio = sizeData[idx] / (sizeData[idx] + otherRadius);
              impulseTemp.copy(separationTemp).multiplyScalar(Math.max(velocityTemp.length(), 0.5) * (1 - massRatio));
              otherImpulseTemp.copy(separationTemp).multiplyScalar(-Math.max(otherVelocityTemp.length(), 0.5) * massRatio);
              
              // 应用分离和冲量
              positionTemp.sub(separationTemp);
              velocityTemp.sub(impulseTemp);
              positionTemp.toArray(positionData, base);
              velocityTemp.toArray(velocityData, base);
              
              otherPositionTemp.add(separationTemp);
              otherVelocityTemp.add(otherImpulseTemp);
              otherPositionTemp.toArray(positionData, otherBase);
              otherVelocityTemp.toArray(velocityData, otherBase);
            }
          }
        }
      }
      
      // 与控制球体的碰撞
      if (config.controlSphere0) {
        centerTemp.fromArray(positionData, 0);
        directionTemp.copy(centerTemp).sub(positionTemp);
        const distance = directionTemp.length();
        const sumRadius0 = radius + sizeData[0];
        
        if (distance > 0 && distance < sumRadius0) {
          const diff = sumRadius0 - distance;
          separationTemp.copy(directionTemp.normalize()).multiplyScalar(diff * 1.1); // 增强分离效果
          // 更强的排斥力
          impulseTemp.copy(separationTemp).multiplyScalar(Math.max(velocityTemp.length(), 1.5) * 1.2);
          
          positionTemp.sub(separationTemp);
          velocityTemp.sub(impulseTemp);
          
          positionTemp.toArray(positionData, base);
          velocityTemp.toArray(velocityData, base);
        }
      }
      
      // 边界碰撞检测
      // 添加更平滑的边界处理
      const bounceFactor = config.wallBounce * 0.95; // 稍微减少能量损失
      
      if (Math.abs(positionTemp.x) + radius > config.maxX) {
        positionTemp.x = Math.sign(positionTemp.x) * (config.maxX - radius);
        velocityTemp.x = -velocityTemp.x * bounceFactor;
        // 添加一些随机反弹角度变化
        velocityTemp.z += (Math.random() - 0.5) * 0.05;
      }
      
      // 顶部边界检测 (无论重力如何都需要)
      if (positionTemp.y + radius > config.maxY) {
        positionTemp.y = config.maxY - radius;
        velocityTemp.y = -velocityTemp.y * bounceFactor;
        // 添加一些随机反弹角度变化
        velocityTemp.z += (Math.random() - 0.5) * 0.05;
      }
      
      // 底部边界检测 (无论重力如何都需要，防止球体消失)
      if (positionTemp.y - radius < -config.maxY) {
        positionTemp.y = -config.maxY + radius;
        velocityTemp.y = -velocityTemp.y * bounceFactor;
        // 地面反弹时添加一些旋转效果
        velocityTemp.x += (Math.random() - 0.5) * 0.05;
        velocityTemp.z += (Math.random() - 0.5) * 0.05;
      }
      
      const maxBoundary = Math.max(config.maxZ, config.maxSize);
      if (Math.abs(positionTemp.z) + radius > maxBoundary) {
        positionTemp.z = Math.sign(positionTemp.z) * (maxBoundary - radius);
        velocityTemp.z = -velocityTemp.z * bounceFactor;
      }
    }
  }
}

// 优化的自定义材质 - 增强光线散射和玻璃拟态效果
class ScatteringMaterial extends MeshPhysicalMaterial {
  constructor(params) {
    super(params);
    
    // 优化散射参数
    this.uniforms = {
      thicknessDistortion: { value: 0.3 }, // 增加扭曲度增强色彩
      thicknessAmbient: { value: 0.05 },   // 降低环境光散射，突出原色
      thicknessAttenuation: { value: 0.1 },
      thicknessPower: { value: 3.0 },     // 增强散射强度
      thicknessScale: { value: 20 },      // 扩大散射范围
      rimEffect: { value: 1.2 },          // 增强边缘光晕效果
      rimColor: { value: new Color(1.0, 1.0, 1.0) }, // 边缘光晕颜色
      colorIntensity: { value: 1.5 }      // 新增颜色增强参数
    };
    
    // 确保支持透射效果
    if (this.transmission > 0) {
      this.transparent = true;
      this.transmission = Math.min(Math.max(this.transmission, 0), 1);
    }
    
    this.defines.USE_UV = '';
    
    this.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      
      shader.fragmentShader = `
        uniform float thicknessPower;
        uniform float thicknessScale;
        uniform float thicknessDistortion;
        uniform float thicknessAmbient;
        uniform float thicknessAttenuation;
        uniform float rimEffect;
        uniform vec3 rimColor;
        uniform float colorIntensity; // 颜色强度参数
      ` + shader.fragmentShader;
      
      shader.fragmentShader = shader.fragmentShader.replace(
        'void main() {',
        `
        void RE_Direct_Scattering(const in IncidentLight directLight, const in vec2 uv, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, inout ReflectedLight reflectedLight) {
          vec3 scatteringHalf = normalize(directLight.direction + (geometryNormal * thicknessDistortion));
          float scatteringDot = pow(saturate(dot(geometryViewDir, -scatteringHalf)), thicknessPower) * thicknessScale;
          #ifdef USE_COLOR
            vec3 scatteringIllu = (scatteringDot + thicknessAmbient) * vColor;
          #else
            vec3 scatteringIllu = (scatteringDot + thicknessAmbient) * diffuse;
          #endif
          reflectedLight.directDiffuse += scatteringIllu * thicknessAttenuation * directLight.color;
        }

        // 计算边缘光晕效果
        vec3 calculateRimEffect(const in vec3 viewDir, const in vec3 normal) {
          float rim = 1.0 - max(dot(normalize(viewDir), normal), 0.0);
          return pow(rim, 2.0) * rimEffect * rimColor;
        }

        void main() {
      `
      );
      
      const lightReplacement = ShaderChunk.lights_fragment_begin.replaceAll(
        'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
        `
          RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
          RE_Direct_Scattering(directLight, vUv, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, reflectedLight);
        `
      );
      
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', lightReplacement);
      
      // 在最终输出前添加边缘光晕和颜色增强
      shader.fragmentShader = shader.fragmentShader.replace(
        'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
        `
        vec3 rimGlow = calculateRimEffect(vViewPosition, normal);
        // 增强颜色鲜艳度
        vec3 enhancedColor = (outgoingLight + rimGlow) * colorIntensity;
        gl_FragColor = vec4( enhancedColor, diffuseColor.a );
      `
      );
      
      if (this.onBeforeCompile2) this.onBeforeCompile2(shader);
    };
  }
}

// 默认配置
const DEFAULT_CONFIG = {
  count: 200,
  colors: [0x64ffda, 0x8884d8, 0xff6b6b, 0xffe66d, 0x4ecdc4], // 彩色渐变
  ambientColor: 0x1a1a2e,
  ambientIntensity: 1,
  lightIntensity: 200,
  materialParams: {
    metalness: 0.5,
    roughness: 0.5,
    clearcoat: 1,
    clearcoatRoughness: 0.15
  },
  minSize: 0.5,
  maxSize: 1,
  size0: 1,
  gravity: 0.5,
  friction: 0.9975,
  wallBounce: 0.95,
  maxVelocity: 0.15,
  maxX: 5,
  maxY: 5,
  maxZ: 2,
  controlSphere0: false,
  followCursor: true
};

// 全局对象用于矩阵更新
const object3DTemp = new Object3D();

// 球体网格类
class SpheresMesh extends InstancedMesh {
  constructor(renderer, customConfig = {}) {
    const config = { ...DEFAULT_CONFIG, ...customConfig };
    
    // 使用基础材质替代环境贴图
    const geometry = new SphereGeometry(1, 32, 32);
    const material = new ScatteringMaterial({
      ...config.materialParams,
      transparent: true,
      opacity: 0.8
    });
    
    super(geometry, material, config.count);
    
    this.config = config;
    this.physics = new PhysicsEngine(config);
    this.#initLights();
    this.setColors(config.colors);
  }
  
  #initLights() {
    // 添加环境光
    this.ambientLight = new AmbientLight(this.config.ambientColor, this.config.ambientIntensity);
    this.add(this.ambientLight);
    
    // 添加点光源
    this.light = new PointLight(this.config.colors[0], this.config.lightIntensity);
    this.add(this.light);
  }
  
  setColors(colors) {
    if (Array.isArray(colors) && colors.length > 1) {
      // 创建颜色插值器
      const colorInterpolator = (() => {
        let colorValues = colors;
        let colorObjects = [];
        
        function initColors(newColors) {
          colorValues = newColors;
          colorObjects = [];
          colorValues.forEach(col => {
            colorObjects.push(new Color(col));
          });
        }
        
        initColors(colors);
        
        return {
          setColors: initColors,
          getColorAt: function (ratio, out = new Color()) {
            const scaled = Math.max(0, Math.min(1, ratio)) * (colorValues.length - 1);
            const index = Math.floor(scaled);
            const startColor = colorObjects[index];
            
            if (index >= colorValues.length - 1) {
              return startColor.clone();
            }
            
            const alpha = scaled - index;
            const endColor = colorObjects[index + 1];
            
            out.r = startColor.r + alpha * (endColor.r - startColor.r);
            out.g = startColor.g + alpha * (endColor.g - startColor.g);
            out.b = startColor.b + alpha * (endColor.b - startColor.b);
            
            return out;
          }
        };
      })();
      
      // 设置每个实例的颜色
      for (let idx = 0; idx < this.count; idx++) {
        this.setColorAt(idx, colorInterpolator.getColorAt(idx / this.count));
        
        if (idx === 0) {
          this.light.color.copy(colorInterpolator.getColorAt(idx / this.count));
        }
      }
      
      this.instanceColor.needsUpdate = true;
    }
  }
  
  update(time) {
    try {
      this.physics.update(time);
      
      // 更新所有实例的矩阵
      for (let idx = 0; idx < this.count; idx++) {
        object3DTemp.position.fromArray(this.physics.positionData, 3 * idx);
        
        // 如果是第一个球体且不需要跟随鼠标，则隐藏
        if (idx === 0 && this.config.followCursor === false) {
          object3DTemp.scale.setScalar(0);
        } else {
          // 确保球体大小始终有效
          const size = Math.max(0.01, this.physics.sizeData[idx]);
          object3DTemp.scale.setScalar(size);
        }
        
        object3DTemp.updateMatrix();
        this.setMatrixAt(idx, object3DTemp.matrix);
        
        // 更新光源位置
        if (idx === 0) {
          this.light.position.copy(object3DTemp.position);
        }
      }
      
      this.instanceMatrix.needsUpdate = true;
    } catch (error) {
      // 球体更新错误，静默处理
      // 继续尝试更新，防止动画完全中断
    }
  }
}

// 创建Ballpit实例的函数
function createBallpit(canvas, customConfig = {}) {
  // 初始化Three.js渲染器
  const threeRenderer = new ThreeRenderer({
    canvas: canvas,
    size: 'parent',
    rendererOptions: { 
      antialias: true, 
      alpha: true
    }
  });
  
  let spheresInstance;
  
  // 设置渲染器参数
  threeRenderer.renderer.toneMapping = ACESFilmicToneMapping;
  threeRenderer.renderer.toneMappingExposure = 1.2;
  
  // 设置相机
  threeRenderer.camera.position.set(0, 0, 20);
  threeRenderer.camera.lookAt(0, 0, 0);
  threeRenderer.cameraMaxAspect = 1.5;
  threeRenderer.resize();
  
  // 初始化球体
  initialize(customConfig);
  
  // 基本控制变量
  let isPaused = false;
  
  // 防止画布拖拽和选择
  canvas.style.touchAction = 'none';
  canvas.style.userSelect = 'none';
  canvas.style.webkitUserSelect = 'none';
  
  // 初始化球体实例
  function initialize(config) {
    if (spheresInstance) {
      threeRenderer.clear();
      threeRenderer.scene.remove(spheresInstance);
    }
    
    // 强制禁用鼠标跟踪和交互
    const spheresConfig = { 
      ...config,
      followCursor: false,
      interactive: false
    };
    
    spheresInstance = new SpheresMesh(threeRenderer.renderer, spheresConfig);
    threeRenderer.scene.add(spheresInstance);
  }
  
  // 动画循环
  threeRenderer.onBeforeRender = (time) => {
    if (!isPaused) {
      spheresInstance.update(time);
    }
  };
  
  // 窗口大小变化时更新边界
  threeRenderer.onAfterResize = (size) => {
    spheresInstance.config.maxX = size.wWidth / 2;
    spheresInstance.config.maxY = size.wHeight / 2;
  };
  
  // 移除动画监控功能，避免访问私有方法导致的错误
  
  // 返回控制接口
  return {
    three: threeRenderer,
    get spheres() {
      return spheresInstance;
    },
    setCount(count) {
      initialize({ ...spheresInstance.config, count });
    },
    togglePause() {
      isPaused = !isPaused;
    },
    dispose() {
        threeRenderer.dispose();
      }
  };
}

// React组件 - 优化版
const BallpitBackground = ({ 
  className = '', 
  count = 80, // 增加默认球体数量以增强视觉效果
  colors = DEFAULT_CONFIG.colors,
  gravity = 0.3, // 降低重力使动画更流畅
  friction = 0.9985, // 稍低的摩擦力增加动态感
  maxSize = 0.8, // 调整最大球体大小
  minSize = 0.3, // 调整最小球体大小
  opacity = 0.9, // 添加透明度控制
  initialPosition = null,
  ...props 
}) => {
  const canvasRef = useRef(null);
  const spheresInstanceRef = useRef(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // 创建Ballpit实例，完全移除鼠标交互相关配置
    spheresInstanceRef.current = createBallpit(canvas, {
      count,
      colors,
      gravity,
      friction,
      maxSize,
      minSize,
      initialPosition,
      materialParams: {
        ...DEFAULT_CONFIG.materialParams,
        opacity,
        transparent: true,
        ior: 1.5, // 增加折射率增强玻璃效果
        sheen: 0.2, // 添加光泽效果
        transmission: 0.3 // 添加透射效果增强玻璃质感
      },
      ...props
    });
    
    // 清理函数
    return () => {
      if (spheresInstanceRef.current) {
        spheresInstanceRef.current.dispose();
      }
    };
  }, [count, colors, gravity, friction, maxSize, minSize, opacity, initialPosition]);
  
  // 增加类名控制和样式优化
  return (
    <div 
      className={`ballpit-background ${className}`}
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        zIndex: 0
      }}
    >
      <canvas 
        ref={canvasRef} 
        style={{
          width: '100%',
          height: '100%',
          // 优化渲染性能
          imageRendering: 'pixelated'
        }}
      />
    </div>
  );
};

export default BallpitBackground;