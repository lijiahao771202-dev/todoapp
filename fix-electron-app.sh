#!/bin/bash

echo "🔧 修复Electron应用包..."

APP_NAME="TodoApp"
APP_DIR="/Users/lijiahao/Applications/${APP_NAME}.app"

# 清理旧的应用
rm -rf "$APP_DIR"

# 创建应用包结构
mkdir -p "$APP_DIR/Contents/MacOS"
mkdir -p "$APP_DIR/Contents/Resources"
mkdir -p "$APP_DIR/Contents/Resources/app/dist"
mkdir -p "$APP_DIR/Contents/Resources/app/node_modules"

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
    <key>NSSupportsAutomaticGraphicsSwitching</key>
    <true/>
</dict>
</plist>
EOF

# 复制Electron二进制文件
echo "📥 复制Electron二进制文件..."
ELECTRON_APP_PATH="./node_modules/electron/dist/Electron.app"
if [ -d "$ELECTRON_APP_PATH" ]; then
    cp "$ELECTRON_APP_PATH/Contents/MacOS/Electron" "$APP_DIR/Contents/MacOS/TodoApp"
    chmod +x "$APP_DIR/Contents/MacOS/TodoApp"
else
    echo "⚠️  未找到Electron二进制文件"
fi

# 复制应用资源
echo "📁 复制应用资源..."
cp -r dist/* "$APP_DIR/Contents/Resources/app/dist/"
cp electron.js "$APP_DIR/Contents/Resources/app/"
cp package.json "$APP_DIR/Contents/Resources/app/"

# 创建简化的electron.js（适用于打包）
cat > "$APP_DIR/Contents/Resources/app/electron-packaged.js" << 'EOF'
const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    },
    titleBarStyle: 'hiddenInset',
    show: false
  });

  // 加载打包后的文件
  mainWindow.loadFile(path.join(__dirname, 'dist/index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  return mainWindow;
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
EOF

# 创建启动脚本
cat > "$APP_DIR/Contents/MacOS/TodoApp" << 'EOF'
#!/bin/bash
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR/../Resources/app"

# 启动Electron应用
exec "$DIR/TodoApp" electron-packaged.js
EOF

chmod +x "$APP_DIR/Contents/MacOS/TodoApp"

# 创建备用启动脚本（使用系统Electron）
cat > "$APP_DIR/Contents/MacOS/TodoApp-direct" << 'EOF'
#!/bin/bash
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR/../Resources/app"

# 尝试使用系统安装的electron
if command -v electron >/dev/null 2>&1; then
    exec electron electron-packaged.js
else
    echo "❌ 请先安装Electron: npm install -g electron"
    echo "或使用开发模式: npm run electron-dev"
    exit 1
fi
EOF

chmod +x "$APP_DIR/Contents/MacOS/TodoApp-direct"

# 创建桌面快捷方式
DESKTOP_LINK="$HOME/Desktop/TodoApp.app"
rm -rf "$DESKTOP_LINK"
cp -r "$APP_DIR" "$DESKTOP_LINK"

echo "✅ 应用包修复完成！"
echo "📍 应用位置：$APP_DIR"
echo "💻 桌面快捷方式：$DESKTOP_LINK"
echo ""
echo "🎯 测试方法："
echo "1. 尝试启动：$APP_DIR/Contents/MacOS/TodoApp-direct"
echo "2. 或使用：open '$APP_DIR'"
echo ""
echo "如果仍然无法启动，请使用开发模式："
echo "npm run electron-dev"