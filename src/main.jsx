import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// 初始化应用（调试信息已移除）

try {
  const root = createRoot(document.getElementById('root'))

  
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
} catch (error) {
  console.error('React渲染失败:', error)
}
