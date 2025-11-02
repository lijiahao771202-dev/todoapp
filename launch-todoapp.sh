#!/bin/bash

echo "🚀 启动TodoApp..."

# 检查开发服务器是否运行
if ! curl -s http://localhost:5173 > /dev/null; then
    echo "📡 开发服务器未运行，正在启动..."
    npm run dev &
    sleep 3
fi

echo "🌐 启动Electron应用..."
# 使用当前目录的electron.cjs文件
electron electron.cjs