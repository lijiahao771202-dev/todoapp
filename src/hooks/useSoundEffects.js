import { useCallback, useEffect, useRef } from 'react';
import { Howl } from 'howler';

// 创建音效 - 使用懒加载和错误处理优化
const createSound = (type) => {
  // 对于data URL的音效，使用常量定义以避免重复创建
  const DATA_URL = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAD/';
  
  // 使用相对路径字符串，让Howler自己处理路径
    const sounds = {
      add: new Howl({ 
        src: [DATA_URL], 
        volume: 0.3,
        preload: true
      }),
      complete: new Howl({
        // 使用正确的相对路径 - 在Vite中，public目录下的文件可以直接通过根路径访问
        src: ['/assets/sounds/完成音效_耳聆网_[声音ID：12432].wav'],
        volume: 0.9,
        html5: true,
        preload: false, // 避免自动预加载导致的错误
        onloaderror: (id, error) => {
          // 音效加载失败，静默处理
        },
        onplayerror: (id, error) => {
          // 音效播放失败，静默处理
          // 尝试重新加载
          const sound = Howl._howls[id];
          if (sound) {
            // 尝试重新加载音效
            sound.unload();
            sound.load();
          }
        },
        onload: () => {
          // 音效加载成功
        }
      }),
    delete: new Howl({ 
      src: [DATA_URL], 
      volume: 0.2,
      preload: true
    }),
    click: new Howl({ 
      src: [DATA_URL], 
      volume: 0.15,
      preload: true
    })
  };
  
  return sounds[type] || null;
};

// 缓存音效实例以避免重复创建
const soundCache = {};

// 自定义钩子，处理音效
export function useSoundEffects() {
  // 使用ref存储音效实例，避免重复创建
  const soundsRef = useRef({});
  
  // 初始化音效实例
  useEffect(() => {
    // 初始化所有音效
    const types = ['add', 'delete', 'click'];
    types.forEach(type => {
      if (!soundsRef.current[type]) {
        soundsRef.current[type] = createSound(type);
      }
    });
    
    // 清理函数
    return () => {
      // 卸载所有音效以释放资源
      Object.values(soundsRef.current).forEach(sound => {
        if (sound && typeof sound.unload === 'function') {
          sound.unload();
        }
      });
      soundsRef.current = {};
    };
  }, []);
  
  const playAddSound = useCallback(() => {
    if (!soundsRef.current.add) {
      soundsRef.current.add = createSound('add');
    }
    soundsRef.current.add.play();
  }, []);
  
  const playCompleteSound = useCallback(() => {
    // 尝试播放完成音效
    
    // 为complete音效单独处理，避免缓存导致的加载问题
    if (!soundsRef.current.complete) {
      soundsRef.current.complete = createSound('complete');
    }
    
    const sound = soundsRef.current.complete;
    
    if (!sound) {
      console.error('无法创建音效实例');
      return;
    }
    
    try {
      // 检查音效是否已加载
      if (sound.state() === 'loaded') {
        sound.play();
        // 音效播放开始
      } else if (sound.state() === 'unloaded') {
        // 如果未加载，重新加载 - 但只尝试一次
        // 音效未加载，开始加载
        
        // 移除之前的事件监听器
        sound.off('load');
        sound.off('loaderror');
        
        // 添加新的事件监听器
        sound.once('load', () => {
          // 音效加载完成，开始播放
          sound.play();
        });
        
        sound.once('loaderror', (id, error) => {
          // 音效重新加载失败，静默处理
          // 降级方案：不播放声音，避免错误影响用户体验
          // 移除失败的音效实例，避免重复尝试
          if (soundsRef.current.complete === sound) {
            soundsRef.current.complete = null;
          }
        });
        
        // 尝试加载
        sound.load();
      } else {
        // 音效状态异常，跳过播放
        // 如果音效正在加载或处于其他状态，跳过播放，避免重复尝试
      }
    } catch (error) {
      // 播放音效时发生错误，静默处理
      // 发生错误时清理音效实例
      if (soundsRef.current.complete === sound) {
        soundsRef.current.complete = null;
      }
    }
  }, []);
  
  const playDeleteSound = useCallback(() => {
    if (!soundsRef.current.delete) {
      soundsRef.current.delete = createSound('delete');
    }
    soundsRef.current.delete.play();
  }, []);
  
  const playClickSound = useCallback(() => {
    if (!soundsRef.current.click) {
      soundsRef.current.click = createSound('click');
    }
    soundsRef.current.click.play();
  }, []);
  
  return {
    playAddSound,
    playCompleteSound,
    playDeleteSound,
    playClickSound
  };
}