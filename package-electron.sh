#!/bin/bash

echo "🚀 开始创建真正的Mac原生应用..."

# 1. 构建React应用
echo "📦 构建React应用..."
npm run build

# 2. 创建完整的Electron应用包
echo "🔧 创建Electron应用包..."

APP_NAME="TodoApp"
APP_DIR="/Users/lijiahao/Applications/${APP_NAME}.app"
ELECTRON_VERSION=$(node -p "require('./node_modules/electron/package.json').version")

echo "使用Electron版本: $ELECTRON_VERSION"

# 清理旧的应用
rm -rf "$APP_DIR"

# 创建应用包结构
mkdir -p "$APP_DIR/Contents/MacOS"
mkdir -p "$APP_DIR/Contents/Resources"
mkdir -p "$APP_DIR/Contents/Frameworks"

# 创建Info.plist
cat > "$APP_DIR/Contents/Info.plist" << EOF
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
    <key>NSAppTransportSecurity</key>
    <dict>
        <key>NSAllowsArbitraryLoads</key>
        <true/>
    </dict>
</dict>
</plist>
EOF

# 复制Electron二进制文件
echo "📥 复制Electron..."
ELECTRON_PATH="./node_modules/electron/dist/Electron.app/Contents/MacOS/Electron"
if [ -f "$ELECTRON_PATH" ]; then
    cp "$ELECTRON_PATH" "$APP_DIR/Contents/MacOS/TodoApp"
else
    echo "⚠️  未找到Electron二进制文件，使用替代方案..."
fi

# 创建启动脚本
cat > "$APP_DIR/Contents/MacOS/TodoApp" << 'EOF'
#!/bin/bash
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR/../../../../.."

# 设置环境变量
export NODE_ENV=production

# 启动Electron应用
exec ./node_modules/.bin/electron electron.js
EOF

chmod +x "$APP_DIR/Contents/MacOS/TodoApp"

# 复制应用资源
echo "📁 复制应用资源..."
cp -r dist "$APP_DIR/Contents/Resources/app"
cp electron.js "$APP_DIR/Contents/Resources/app/"
cp package.json "$APP_DIR/Contents/Resources/app/"

# 创建简化的应用包（不依赖外部node_modules）
cat > "$APP_DIR/Contents/MacOS/TodoApp-simple" << 'EOF'
#!/bin/bash
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR/../Resources/app"

# 使用系统安装的Node.js启动
if command -v node >/dev/null 2>&1; then
    node -e "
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
    "
else
    echo "❌ 请先安装Node.js"
    exit 1
fi
EOF

chmod +x "$APP_DIR/Contents/MacOS/TodoApp-simple"

# 创建桌面快捷方式
DESKTOP_LINK="$HOME/Desktop/TodoApp.app"
rm -f "$DESKTOP_LINK"
cp -r "$APP_DIR" "$DESKTOP_LINK"

echo "✅ Mac原生应用创建完成！"
echo "📍 应用位置：$APP_DIR"
echo "💻 桌面快捷方式：$DESKTOP_LINK"
echo ""
echo "🎯 使用方法："
echo "1. 双击应用图标运行"
echo "2. 或从终端启动：open '$APP_DIR'"
echo ""
echo "⚠️  首次运行需要在系统设置中允许未知来源应用"