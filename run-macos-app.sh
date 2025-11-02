#!/bin/bash

# 简单的Mac应用启动器
echo "🚀 启动待办事项应用..."

# 进入构建目录
cd "$(dirname "$0")/dist"

# 启动本地服务器并打开浏览器
if command -v python3 &> /dev/null; then
    echo "正在启动本地服务器..."
    python3 -m http.server 8080 &
    SERVER_PID=$!
    sleep 2
    open "http://localhost:8080"
    echo "✅ 应用已在浏览器中打开: http://localhost:8080"
    echo "按 Ctrl+C 停止服务器"
    trap "kill $SERVER_PID 2>/dev/null" EXIT
    wait $SERVER_PID
elif command -v python &> /dev/null; then
    echo "正在启动本地服务器..."
    python -m SimpleHTTPServer 8080 &
    SERVER_PID=$!
    sleep 2
    open "http://localhost:8080"
    echo "✅ 应用已在浏览器中打开: http://localhost:8080"
    echo "按 Ctrl+C 停止服务器"
    trap "kill $SERVER_PID 2>/dev/null" EXIT
    wait $SERVER_PID
else
    echo "请安装Python以使用此应用，或直接打开 dist/index.html"
    open "index.html"
fi