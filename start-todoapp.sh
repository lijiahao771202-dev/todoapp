#!/bin/bash

# 创建最终的Electron启动脚本
cd /Users/lijiahao/todo1111

echo "🚀 启动TodoApp应用..."
echo "📍 工作目录: $(pwd)"
echo "🌐 检查开发服务器状态..."

# 检查开发服务器是否在运行
if curl -s http://localhost:5173 > /dev/null; then
    echo "✅ 开发服务器正在运行"
else
    echo "⚠️  开发服务器未运行，正在启动..."
    npm run dev &
    sleep 5
fi

echo "🎯 启动Electron应用..."
electron electron-debug.cjs &

APP_PID=$!
echo "📱 Electron应用已启动 (PID: $APP_PID)"
echo "⏰ 等待应用窗口显示..."

# 等待几秒钟让应用启动
sleep 3

echo "🔍 检查应用状态..."
if ps -p $APP_PID > /dev/null; then
    echo "✅ 应用正在运行"
    echo "💡 如果窗口未显示，请检查："
    echo "   - 查看屏幕边缘是否有隐藏窗口"
    echo "   - 检查Dock栏是否有应用图标"
    echo "   - 使用Command+Tab切换应用"
    echo "   - 查看活动监视器中的Electron进程"
else
    echo "❌ 应用启动失败"
fi

echo ""
echo "📝 使用说明："
echo "   - 开发者工具已自动打开"
echo "   - 应用会显示在屏幕上"
echo "   - 如果窗口在屏幕外，尝试拖动或调整屏幕分辨率"
echo ""
echo "🛑 停止应用: kill $APP_PID"