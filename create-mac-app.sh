#!/bin/bash

# 创建真正的Mac应用包结构
APP_NAME="TodoApp"
APP_DIR="/Users/lijiahao/Applications/${APP_NAME}.app"

# 清理旧的应用
rm -rf "$APP_DIR"

# 创建应用包结构
mkdir -p "$APP_DIR/Contents/MacOS"
mkdir -p "$APP_DIR/Contents/Resources"
mkdir -p "$APP_DIR/Contents/Frameworks"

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
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleExecutable</key>
    <string>TodoApp</string>
    <key>LSMinimumSystemVersion</key>
    <string>10.11.0</string>
    <key>NSHighResolutionCapable</key>
    <true/>
    <key>NSSupportsAutomaticGraphicsSwitching</key>
    <true/>
</dict>
</plist>
EOF

# 创建启动脚本
cat > "$APP_DIR/Contents/MacOS/TodoApp" << 'EOF'
#!/bin/bash
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

# 启动Electron应用
/Users/lijiahao/todo1111/node_modules/.bin/electron /Users/lijiahao/todo1111/electron.js
EOF

chmod +x "$APP_DIR/Contents/MacOS/TodoApp"

# 复制应用图标（如果有的话）
if [ -f "/Users/lijiahao/todo1111/icon.icns" ]; then
    cp "/Users/lijiahao/todo1111/icon.icns" "$APP_DIR/Contents/Resources/"
fi

echo "Mac应用包已创建：$APP_DIR"
echo "你可以双击运行或从终端启动：open '$APP_DIR'"