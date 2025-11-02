#!/bin/bash

# 创建Mac应用包
echo "正在创建Mac应用包..."

# 创建应用目录结构
APP_NAME="TodoApp"
APP_DIR="$HOME/Applications/$APP_NAME.app"
CONTENTS_DIR="$APP_DIR/Contents"
MACOS_DIR="$CONTENTS_DIR/MacOS"
RESOURCES_DIR="$CONTENTS_DIR/Resources"

# 清理旧的应用包
if [ -d "$APP_DIR" ]; then
    echo "清理旧的应用包..."
    rm -rf "$APP_DIR"
fi

# 创建目录结构
mkdir -p "$MACOS_DIR"
mkdir -p "$RESOURCES_DIR"

# 复制构建后的文件
echo "复制构建文件..."
cp -r dist/* "$RESOURCES_DIR/"

# 创建启动脚本
cat > "$MACOS_DIR/$APP_NAME" << 'EOF'
#!/bin/bash

# 获取应用目录
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
RESOURCES_DIR="$APP_DIR/Resources"

# 启动本地服务器并打开浏览器
cd "$RESOURCES_DIR"

# 使用Python启动简单HTTP服务器（如果可用）
if command -v python3 &> /dev/null; then
    echo "正在启动本地服务器..."
    python3 -m http.server 8080 &
    SERVER_PID=$!
    sleep 2
    open "http://localhost:8080"
    echo "应用已在浏览器中打开: http://localhost:8080"
    echo "按 Ctrl+C 停止服务器"
    wait $SERVER_PID
elif command -v python &> /dev/null; then
    echo "正在启动本地服务器..."
    python -m SimpleHTTPServer 8080 &
    SERVER_PID=$!
    sleep 2
    open "http://localhost:8080"
    echo "应用已在浏览器中打开: http://localhost:8080"
    echo "按 Ctrl+C 停止服务器"
    wait $SERVER_PID
else
    echo "请安装Python以使用此应用，或直接打开 $RESOURCES_DIR/index.html"
    open "$RESOURCES_DIR/index.html"
fi
EOF

# 使启动脚本可执行
chmod +x "$MACOS_DIR/$APP_NAME"

# 创建Info.plist
cat > "$CONTENTS_DIR/Info.plist" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleName</key>
    <string>$APP_NAME</string>
    <key>CFBundleDisplayName</key>
    <string>待办事项应用</string>
    <key>CFBundleIdentifier</key>
    <string>com.todoapp.macos</string>
    <key>CFBundleVersion</key>
    <string>1.0.0</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleExecutable</key>
    <string>$APP_NAME</string>
    <key>NSHighResolutionCapable</key>
    <true/>
    <key>LSUIElement</key>
    <false/>
</dict>
</plist>
EOF

# 创建图标（使用文本方式创建简单图标）
cat > "$RESOURCES_DIR/AppIcon.icns" << 'EOF'
# 这里可以放置实际的图标文件
# 你可以用自己的.icns文件替换这个
EOF

echo "✅ Mac应用包创建完成！"
echo "应用位置: $APP_DIR"
echo ""
echo "使用方法:"
echo "1. 打开终端，运行: open '$APP_DIR'"
echo "2. 或者双击: $MACOS_DIR/$APP_NAME"
echo ""
echo "注意: 首次运行可能需要在系统设置中允许运行未知来源的应用"

# 创建桌面快捷方式
DESKTOP_LINK="$HOME/Desktop/TodoApp.app"
if [ -d "$HOME/Desktop" ]; then
    ln -s "$APP_DIR" "$DESKTOP_LINK" 2>/dev/null || true
    echo "✅ 已在桌面创建快捷方式"
fi

echo "🎉 打包完成！你可以开始使用应用了。"