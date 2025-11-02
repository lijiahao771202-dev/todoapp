import React from 'react'

export default function TestApp() {
  return (
    <div style={{
      backgroundColor: 'green',
      color: 'white',
      padding: '20px',
      fontSize: '24px',
      fontWeight: 'bold',
      textAlign: 'center',
      margin: '50px',
      border: '5px solid red'
    }}>
      🎉 TestApp 组件已渲染！React 工作正常！
      <br />
      <br />
      如果看到这个消息，说明React渲染没有问题。
    </div>
  )
}