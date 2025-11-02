#!/bin/bash

echo "🔧 创建简化版Electron应用..."

APP_NAME="TodoApp"
APP_DIR="/Users/lijiahao/Applications/${APP_NAME}.app"

# 清理旧的应用
rm -rf "$APP_DIR"

# 创建应用包结构
mkdir -p "$APP_DIR/Contents/MacOS"
mkdir -p "$APP_DIR/Contents/Resources"

# 创建Info.plist
cat > "$APP_DIR/Contents/Info.plist" << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleName</key>
    <string>TodoApp</string>
    <key>CFBundleDisplayName</key>
    <string>TodoApp</string>
    <key>CFBundleIdentifier</key>
    <string>com.todoapp.electron</string>
    <key>CFBundleVersion</key>
    <string>1.0.0</string>
    <key>CFBundleShortVersionString</key>
    <string>1.0.0</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleExecutable</key>
    <string>TodoApp</string>
    <key>LSMinimumSystemVersion</key>
    <string>10.11.0</string>
    <key>NSHighResolutionCapable</key>
    <true/>
</dict>
</plist>
EOF

# 创建启动脚本
cat > "$APP_DIR/Contents/MacOS/TodoApp" << 'EOF'
#!/bin/bash
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR/../../../.."

# 启动Electron应用
electron electron.cjs
EOF

chmod +x "$APP_DIR/Contents/MacOS/TodoApp"

# 创建桌面快捷方式
DESKTOP_LINK="$HOME/Desktop/TodoApp.app"
rm -rf "$DESKTOP_LINK"
cp -r "$APP_DIR" "$DESKTOP_LINK"

echo "✅ 简化版Electron应用创建完成！"
echo "📍 应用位置：$APP_DIR"
echo "💻 桌面快捷方式：$DESKTOP_LINK"
echo ""
echo "🎯 使用方法："
echo "1. 双击桌面上的 TodoApp.app"
echo "2. 或在终端运行：$APP_DIR/Contents/MacOS/TodoApp"
echo "3. 确保开发服务器已启动：npm run dev"