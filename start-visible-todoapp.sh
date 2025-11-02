#!/bin/bash

echo "🚀 TodoApp 启动脚本"
echo "===================="

# 由于直接使用生产构建，不需要启动开发服务器
echo "📦 配置为使用生产构建版本..."

# 停止现有的Electron进程
echo "🛑 停止现有Electron进程..."
pkill -f electron-force-visible.cjs 2>/dev/null || true
pkill -f electron-visible.cjs 2>/dev/null || true
pkill -f electron-debug.cjs 2>/dev/null || true

sleep 2

# 启动Electron应用
echo "🎯 启动Electron应用..."
electron electron-force-visible.cjs &
ELECTRON_PID=$!

echo "📱 Electron应用已启动 (PID: $ELECTRON_PID)"
echo ""
echo "⏳ 等待窗口显示..."
sleep 5

# 尝试激活应用
echo "🔍 尝试激活应用窗口..."
osascript -e 'tell application "Electron" to activate' 2>/dev/null || echo "⚠️  无法自动激活应用，请手动点击Dock栏图标"

echo ""
echo "✅ 启动完成！"
echo "📋 使用说明："
echo "   - 如果窗口未显示，请检查Dock栏是否有Electron图标"
echo "   - 点击Dock栏图标或按Command+Tab切换到应用"
echo "   - 开发者工具已自动打开"
echo "   - 按 Command+Q 退出应用"
echo ""
echo "按任意键查看进程状态..."
read -n 1 -s

# 显示进程状态
echo ""
echo "📊 进程状态："
ps aux | grep -E "(electron|npm)" | grep -v grep | head -5

echo ""
echo "🎉 应用运行中！请查看屏幕上的Electron窗口。"