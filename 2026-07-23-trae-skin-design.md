# Trae Skin -- Trae Work 换皮肤插件设计方案

> 文档版本：2.0  
> 日期：2026-07-23  
> 状态：设计评审中  
> 变更：v2.0 从"自动化 patch workbench.html"改为"CDP 注入 + 桌面快捷方式封装"方案

---

## 一、项目概述

### 1.1 背景

2026 年 7 月，GitHub 用户 Fei-Away 发起的开源项目 **Codex Dream Skin** 上线首日即获得 4800+ Star，核心是通过本地 CDP（Chrome DevTools Protocol）连接为 Codex Desktop 注入可逆主题，不修改官方应用包，一键还原。这一爆火现象说明开发者对"IDE 个性化皮肤"有强烈需求。Trae Work（原 TRAE SOLO，2026年6月9日更名）作为基于 Electron 的 AI 原生 IDE，目前缺少类似的整体换肤方案。

### 1.2 目标

为 Trae Work 设计一款名为 **Trae Skin** 的换皮肤工具，实现：

- **双层换肤**：同时管理"外壳皮肤"（窗口背景、侧边栏、标题栏等）和"编辑器主题"（语法高亮配色），联动切换
- **桌面快捷方式封装启动**：安装脚本在桌面创建特殊快捷方式，用户双击即以 CDP 模式启动 Trae Work，无需手动配置参数
- **可逆零侵入**：不修改官方应用包和任何文件，断开 CDP 连接即恢复原始外观，Trae Work 升级完全不受影响
- **内置精选 + 本地导入**：开箱即用 10 套精选皮肤，同时支持导入第三方 `.trae-skin` 皮肤包

### 1.3 非目标（YAGNI）

- 不做在线皮肤商店（后续可扩展）
- 不做字体/图标包替换
- 不做窗口装饰（圆角、透明度等操作系统级改动）
- 不支持 macOS/Linux（首版仅 Windows）

### 1.4 已验证的可行性

在本机（Windows）实测确认：

- Trae Work 可执行文件路径：`D:\LeStoreDownload\TRAEWork\TRAE SOLO CN.exe`
- 以 `--remote-debugging-port=9223` 参数启动后，CDP 端口可用，`http://127.0.0.1:9223/json/version` 正常返回浏览器版本信息
- Trae Work 基于 Electron 39.2.7（Chrome 142 内核），CDP 协议完整支持

---

## 二、整体架构

### 2.1 架构总览

```
┌─────────────────────────────────────────────────────┐
│           Trae Skin 主程序（独立 Node.js 进程）         │
│                                                       │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────┐  │
│  │  SkinManager  │  │  CdpEngine   │  │ ThemeEngine│  │
│  │  皮肤管理器    │  │  CDP 注入引擎  │  │  主题引擎   │  │
│  └──────┬───────┘  └──────┬───────┘  └─────┬──────┘  │
│         │                 │                 │          │
│         └────────┬────────┘                 │          │
│           皮肤配置存储                       │          │
│         (本地 JSON 文件)                    │          │
│                                            │          │
├────────────────────────────────────────────┼──────────┤
│              UI 层（Web 面板）               │          │
│  ┌──────────────────────────────┐         │          │
│  │  皮肤管理面板（SkinPanel）     │         │          │
│  │  - 浏览器打开 localhost:9224   │         │          │
│  │  - 皮肤卡片网格               │         │          │
│  │  - 预览 / 应用 / 导入         │         │          │
│  └──────────────────────────────┘         │          │
│  ┌──────────────────────────────┐         │          │
│  │  系统托盘（Tray）              │         │          │
│  │  - 当前皮肤名 + 快速切换菜单   │         │          │
│  └──────────────────────────────┘         │          │
│                                            │          │
├────────────────────────────────────────────┼──────────┤
│              皮肤层（注入层）                            │
│  ┌─────────────────┐  ┌─────────────────┐            │
│  │  外壳皮肤         │  │  编辑器主题        │            │
│  │  CSS via CDP     │  │  theme.json      │            │
│  │  (运行时注入)     │  │  (VS Code API)  │            │
│  └─────────────────┘  └─────────────────┘            │
│         ↑                              ↑              │
│         └─────── Trae Work 进程 ────────┘              │
│         (以 --remote-debugging-port 启动)               │
└─────────────────────────────────────────────────────┘
```

**与 v1.0 架构的区别：**

| 对比项 | v1.0（patch 方案） | v2.0（CDP 方案） |
|--------|-------------------|-----------------|
| 运行形态 | VS Code 扩展（Extension Host 内） | 独立 Node.js 进程 |
| 外壳注入方式 | patch workbench.html 注入 `<link>` | CDP `CSS.add` 运行时注入 |
| 启动方式 | 正常启动 Trae Work | 桌面快捷方式以 `--remote-debugging-port` 启动 |
| 编辑器主题 | VS Code 主题 API | CDP 执行 `workbench.colorTheme` 设置命令 |
| UI 交互 | 侧边栏 Webview + 状态栏 | Web 面板 + 系统托盘 |
| 对官方文件 | 修改（自动备份还原） | **完全不修改** |

### 2.2 核心模块职责

| 模块 | 职责 | 关键接口 |
|------|------|---------|
| **SkinManager** | 皮肤包元数据管理、当前激活皮肤、切换逻辑、本地导入 | `listSkins()`, `applySkin(id)`, `importSkin(path)` |
| **CdpEngine** | 通过 CDP 连接 Trae Work，注入 CSS，执行主题切换命令 | `connect()`, `injectCss(css)`, `removeCss()`, `executeCommand(cmd)` |
| **ThemeEngine** | 通过 CDP 执行 VS Code 命令切换编辑器配色，与外壳皮肤联动 | `applyTheme(themeId)`, `getTheme()` |
| **SkinPanel** | Web 面板（localhost），卡片式浏览皮肤、预览、应用、导入 | HTTP API + 静态页面 |
| **Tray** | 系统托盘显示当前皮肤名，右键菜单快速切换 | `createTray()`, `updateLabel()` |
| **Launcher** | 安装时创建桌面快捷方式，封装 `--remote-debugging-port` 启动参数 | `install()`, `createShortcut()` |

### 2.3 联动机制

切换皮肤时，SkinManager 同时触发两条路径：

1. **外壳层**：通知 CdpEngine 将选中皮肤的 CSS 通过 CDP `CSS.add` 注入到页面 -> 窗口外壳即时变化，无需重启
2. **编辑器层**：通知 ThemeEngine 通过 CDP 执行 `workbench.action.setColorTheme` 命令 -> 编辑器配色即时变化

两条路径独立但联动，保证视觉一致性。全部通过 CDP 运行时注入，不修改任何文件。

---

## 三、技术方案

### 3.1 外壳皮肤层 -- CDP 注入机制

#### 3.1.1 方案选择

采用与 Codex Dream Skin 相同的 CDP（Chrome DevTools Protocol）注入方案。Trae Work 以 `--remote-debugging-port=9223` 参数启动后，暴露 CDP 端点，Trae Skin 主程序通过 WebSocket 连接，使用 `CSS.add` 方法在运行时注入自定义 CSS。

**核心优势：**

- **零文件修改**：不碰官方安装目录的任何文件，应用包和签名完全不动
- **即时生效**：CSS 注入后立即生效，切换皮肤无需重启窗口
- **一键还原**：断开 CDP 连接或移除注入的 CSS 即恢复原始外观
- **升级免疫**：Trae Work 升级不受任何影响，无需重新 patch

**代价：**

- 用户需要通过桌面快捷方式启动 Trae Work（不能直接双击原始图标）
- 启动时多一个后台进程（Trae Skin 主程序，内存占用约 30-50MB）

#### 3.1.2 桌面快捷方式封装

安装脚本在桌面创建快捷方式，封装特殊启动逻辑：

```
用户双击桌面 "Trae Skin" 快捷方式
        │
        ▼
  启动 Trae Skin 主程序（后台 Node.js）
        │
        ▼
  主程序启动 Trae Work
  (TRAE SOLO CN.exe --remote-debugging-port=9223)
        │
        ▼
  等待 CDP 端口就绪（轮询 http://127.0.0.1:9223/json/version）
        │
        ▼
  CDP 连接成功 -> 注入当前皮肤的 CSS
        │
        ▼
  启动 Web 管理面板 (localhost:9224)
  启动系统托盘
        │
        ▼
  Trae Work 正常使用，皮肤已生效
```

快捷方式的目标命令：

```powershell
# 桌面快捷方式 Target
node "C:\Users\{user}\.trae-skin\launcher.js"

# launcher.js 内部执行：
# 1. spawn TRAE SOLO CN.exe --remote-debugging-port=9223
# 2. 轮询 CDP 端口
# 3. 连接 CDP，注入皮肤
# 4. 启动托盘和 Web 面板
```

#### 3.1.3 CDP 连接与 CSS 注入流程

```
CdpEngine.connect()
        │
        ▼
  获取 http://127.0.0.1:9223/json 页面列表
        │
        ▼
  找到 type=page 的主窗口目标
  (url 包含 solo-lite 或 workbench)
        │
        ▼
  建立 WebSocket 连接到目标的 webSocketDebuggerUrl
        │
        ▼
  发送 CSS.enable 命令
        │
        ▼
  发送 CSS.addStyleSheet 命令
  参数: { source: skinCSSContent }
        │
        ▼
  返回 styleSheetId
  (保存用于后续移除/更新)
        │
        ▼
  外壳样式即时生效
```

#### 3.1.4 切换皮肤时的 CSS 更新

切换皮肤不需要重新连接 CDP，只需更新注入的 CSS：

```
CdpEngine.updateCss(newCss)
        │
        ▼
  发送 CSS.removeStyleSheet 命令
  (移除旧的 styleSheetId)
        │
        ▼
  发送 CSS.addStyleSheet 命令
  (注入新的 CSS 内容)
        │
        ▼
  保存新的 styleSheetId
        │
        ▼
  外壳样式即时更新，无需重启
```

#### 3.1.5 还原流程

```
用户点击"还原原始外观" / 退出 Trae Skin
        │
        ▼
  CdpEngine.disconnect()
        │
        ▼
  发送 CSS.removeStyleSheet 命令
  (移除所有注入的 CSS)
        │
        ▼
  关闭 WebSocket 连接
        │
        ▼
  Trae Work 恢复原始外观
  (CDP 端口仍开着，但无注入)
        │
        ▼
  可选：关闭 Trae Skin 主程序
  Trae Work 继续正常运行
```

### 3.2 编辑器主题层

通过 CDP 执行 VS Code 命令切换编辑器配色：

- CdpEngine 连接到 Trae Work 后，通过 `Runtime.evaluate` 执行 VS Code 内部 API
- 或通过 `Input.dispatchKeyEvent` 触发命令面板输入命令

```javascript
// 通过 CDP 执行主题切换
cdp.send('Runtime.evaluate', {
  expression: `
    // 方式1：通过配置 API
    vscode.workspace.getConfiguration('workbench').update('colorTheme', 'Trae Skin: Midnight Aurora', true);
  `
});

// 或方式2：通过执行命令
cdp.send('Runtime.evaluate', {
  expression: `
    vscode.commands.executeCommand('workbench.action.setColorTheme', {
      id: 'trae-skin.midnight-aurora'
    });
  `
});
```

**注意**：编辑器主题需要预先注册。由于 Trae Skin 是独立进程而非 VS Code 扩展，主题注册有两种方式：
- **方式 A**：同时提供一个轻量 VS Code 扩展（仅注册主题，不含其他逻辑），通过 CLI 安装
- **方式 B**：通过 CDP 动态注入主题 JSON（更复杂但无需安装扩展）

推荐方式 A，轻量扩展只负责注册主题配色，不参与运行时逻辑。

### 3.3 皮肤包格式（.trae-skin）

#### 3.3.1 格式定义

`.trae-skin` 是一个 ZIP 压缩包，解压后目录结构：

```
my-skin/
├── skin.json          # 皮肤元数据
├── shell.css          # 外壳皮肤样式
├── theme.json         # 编辑器主题配色
├── preview.png        # 预览缩略图
└── assets/            # 背景壁纸等资源
    ├── bg-editor.jpg
    ├── bg-sidebar.jpg
    └── bg-panel.jpg
```

#### 3.3.2 skin.json 结构

```json
{
  "id": "midnight-aurora",
  "name": "午夜极光",
  "version": "1.0.0",
  "author": "Trae Skin",
  "description": "深紫极光渐变背景，冷色调语法高亮",
  "type": "dark",
  "effects": {
    "background": {
      "editor": { "type": "image", "src": "assets/bg-editor.jpg", "opacity": 0.15 },
      "sidebar": { "type": "image", "src": "assets/bg-sidebar.jpg", "opacity": 0.1 },
      "panel": { "type": "image", "src": "assets/bg-panel.jpg", "opacity": 0.1 }
    },
    "filters": {
      "editor": "blur(2px)",
      "sidebar": "blur(3px) brightness(0.9)"
    },
    "animations": {
      "enabled": true,
      "type": "gradient-shift"
    }
  },
  "theme": {
    "label": "Trae Skin: Midnight Aurora",
    "path": "theme.json"
  },
  "shell": {
    "path": "shell.css"
  }
}
```

### 3.4 背景特效层

通过 CSS 实现三种特效类型：

| 特效类型 | 实现方式 | 性能影响 |
|---------|---------|---------|
| **背景壁纸** | `background-image` + `opacity` 分区域设置 | 低 |
| **毛玻璃滤镜** | `backdrop-filter: blur()` | 中（GPU 加速） |
| **渐变动画** | `@keyframes` + `background-position` 动画 | 中 |

#### 3.4.1 CSS 生成

shell.css 由 SkinManager 根据当前皮肤的 `effects` 配置动态生成，背景图片路径转换为 base64 内联（因为 CDP 注入的 CSS 无法引用本地 file:// 路径）：

```css
/* 动态生成示例：午夜极光 */

/* 背景壁纸 - 编辑器区域 */
.monaco-editor .overflow-guard {
  position: relative;
}
.monaco-editor .overflow-guard::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image: url("data:image/jpeg;base64,/9j/4AAQ...");
  background-size: cover;
  opacity: 0.15;
  z-index: 0;
  pointer-events: none;
}

/* 毛玻璃 - 侧边栏 */
.activitybar,
.sidebar {
  backdrop-filter: blur(3px) brightness(0.9);
}

/* 渐变动画 - 标题栏 */
.titlebar {
  background: linear-gradient(270deg, #1a1a2e, #16213e, #0f3460);
  background-size: 400% 400%;
  animation: gradient-shift 8s ease infinite;
}

@keyframes gradient-shift {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}
```

**与 v1.0 的区别**：背景图片必须转为 base64 内联到 CSS 中，因为 CDP 注入的 CSS 无法通过 `file://` 引用本地文件。大图片需压缩到 200KB 以内避免 CSS 过大。

### 3.5 UI 交互层

#### 3.5.1 Web 管理面板（SkinPanel）

- Trae Skin 主程序启动时在 `localhost:9224` 开启 HTTP 服务
- 自动打开浏览器，或用户从系统托盘点击"打开皮肤面板"
- 卡片网格布局，每个卡片显示：预览图 + 皮肤名 + 类型标签
- 操作：单击预览大图、点击"应用"按钮切换皮肤、"导入"按钮选择本地 `.trae-skin` 文件
- 支持搜索过滤

#### 3.5.2 系统托盘（Tray）

- 系统托盘显示 Trae Skin 图标 + 当前皮肤名
- 右键菜单：快速切换皮肤列表、"打开面板"、"还原原始外观"、"退出"

#### 3.5.3 命令行命令

| 命令 | 说明 |
|------|------|
| `trae-skin switch` | 弹出交互式选择皮肤 |
| `trae-skin import <path>` | 导入指定路径的 .trae-skin 文件 |
| `trae-skin restore` | 一键还原到 Trae Work 原始外观 |
| `trae-skin list` | 列出所有已安装的皮肤 |
| `trae-skin panel` | 打开 Web 管理面板 |

---

## 四、数据流

### 4.1 启动流程

```
用户双击桌面 "Trae Skin" 快捷方式
        │
        ▼
  启动 Trae Skin 主程序 (launcher.js)
        │
        ▼
  读取配置文件 ~/.trae-skin/config.json
  获取当前激活皮肤 ID
        │
        ▼
  启动 Trae Work
  spawn: TRAE SOLO CN.exe --remote-debugging-port=9223
        │
        ▼
  轮询 http://127.0.0.1:9223/json/version
  (最多等待 30 秒)
        │
     超时 -> 弹出错误提示
        │
     CDP 就绪
        ▼
  CdpEngine.connect()
  连接 WebSocket，发送 CSS.enable
        │
        ▼
  SkinManager 加载当前皮肤
  生成 shell.css（含 base64 图片）
        │
        ▼
  CdpEngine.injectCss(css)
  ThemeEngine.applyTheme(themeId)
        │
        ▼
  启动 Web 面板 (localhost:9224)
  启动系统托盘
        │
        ▼
  皮肤已生效，Trae Work 正常使用
```

### 4.2 切换皮肤流程

```
用户在 Web 面板点击"应用" / 托盘菜单选择皮肤
        │
        ▼
  SkinManager.applySkin(id)
        │
        ▼
  读取皮肤配置 skin.json
        │
        ├──────────────────────────┐
        ▼                          ▼
  CdpEngine               ThemeEngine
  .updateCss()            .applyTheme()
        │                          │
        ▼                          ▼
  移除旧 CSS              CDP 执行
  注入新 CSS              setColorTheme 命令
  (含 base64 图片)        (即时生效)
        │                          │
        ▼                          ▼
  外壳样式即时更新         编辑器配色即时更新
  (无需重启)              (无需重启)
        │
        ▼
  更新 config.json:
  currentSkinId = id
        │
        ▼
  更新托盘文本
  更新 Web 面板选中状态
```

### 4.3 导入皮肤流程

```
用户在 Web 面板点击"导入皮肤包"
        │
        ▼
  文件选择器 (.trae-skin)
        │
        ▼
  解压 ZIP -> 校验 skin.json 格式
        │
     校验失败 -> 弹错误提示
        │
     校验通过
        ▼
  复制到 ~/.trae-skin/skins/{id}/
        │
        ▼
  复制 theme.json -> 轻量扩展 themes/ 目录
  (需重启 Trae Work 生效)
        │
        ▼
  SkinManager 刷新皮肤列表
  Web 面板更新卡片
        │
        ▼
  弹提示："导入成功，切换到该皮肤？"
```

### 4.4 还原流程

```
用户点击"还原原始外观" / 退出 Trae Skin
        │
        ▼
  CdpEngine.disconnect()
        │
        ▼
  发送 CSS.removeStyleSheet
  (移除所有注入的 CSS)
        │
        ▼
  关闭 WebSocket 连接
        │
        ▼
  更新 config.json:
  currentSkinId = null
        │
        ▼
  Trae Work 恢复原始外观
  (进程继续运行，CDP 端口仍开着)
        │
        ▼
  可选：关闭 Trae Skin 主程序
  Trae Work 继续正常运行
```

---

## 五、目录结构

```
trae-skin/
├── package.json                 # 项目清单
├── tsconfig.json
├── webpack.config.js
├── README.md
│
├── src/
│   ├── launcher.ts              # 启动入口（创建桌面快捷方式时调用）
│   ├── main.ts                  # 主程序入口
│   │
│   ├── core/
│   │   ├── skinManager.ts       # 皮肤管理器
│   │   ├── cdpEngine.ts         # CDP 注入引擎
│   │   ├── themeEngine.ts       # 主题引擎（通过 CDP 执行）
│   │   └── skinGenerator.ts     # CSS 动态生成器（含 base64 转换）
│   │
│   ├── ui/
│   │   ├── webServer.ts         # Web 面板 HTTP 服务
│   │   ├── tray.ts              # 系统托盘
│   │   └── web/
│   │       ├── index.html       # 面板页面
│   │       ├── style.css        # 面板样式
│   │       └── app.js           # 面板逻辑
│   │
│   ├── commands/
│   │   ├── switch.ts            # 切换皮肤命令
│   │   ├── import.ts            # 导入皮肤命令
│   │   ├── restore.ts           # 还原命令
│   │   └── list.ts              # 列出皮肤命令
│   │
│   ├── installer/
│   │   ├── install.ts           # 安装脚本（创建快捷方式、复制文件）
│   │   ├── uninstall.ts         # 卸载脚本（删除快捷方式、还原）
│   │   └── shortcut.ts          # Windows 快捷方式创建工具
│   │
│   ├── models/
│   │   ├── skin.ts              # 皮肤数据模型
│   │   └── constants.ts         # 常量定义
│   │
│   └── utils/
│       ├── fileUtils.ts         # 文件操作工具
│       ├── cdpClient.ts         # CDP WebSocket 客户端封装
│       ├── base64Utils.ts       # 图片转 base64 工具
│       └── zipUtils.ts          # ZIP 解压工具
│
├── theme-extension/             # 轻量 VS Code 扩展（仅注册主题）
│   ├── package.json             # 扩展清单（contributes.themes）
│   ├── themes/                  # 编辑器主题 JSON
│   │   ├── midnight-aurora.json
│   │   ├── sakura-dream.json
│   │   ├── deep-ocean.json
│   │   ├── forest-mist.json
│   │   ├── sunset-glow.json
│   │   ├── neon-cyber.json
│   │   ├── aurora-borealis.json
│   │   ├── vintage-paper.json
│   │   ├── monochrome.json
│   │   └── candy-pop.json
│   └── README.md
│
├── builtin-skins/               # 内置皮肤包
│   ├── midnight-aurora/
│   │   ├── skin.json
│   │   ├── shell.css
│   │   ├── theme.json
│   │   ├── preview.png
│   │   └── assets/
│   ├── sakura-dream/
│   ├── deep-ocean/
│   └── ... (共 10 套)
│
├── scripts/
│   ├── install.ps1              # Windows 安装脚本
│   └── uninstall.ps1            # Windows 卸载脚本
│
└── media/                       # 自身资源
    ├── icon.ico                 # 应用图标（用于快捷方式和托盘）
    ├── icon.svg
    └── placeholder.png
```

**运行时目录（用户机器上）：**

```
~/.trae-skin/                    # 用户数据目录
├── config.json                  # 配置文件（当前皮肤、用户偏好）
├── skins/                       # 皮肤包存储
│   ├── builtin/                 # 内置皮肤（安装时复制）
│   └── imported/                # 用户导入的皮肤
├── launcher.js                  # 启动器（快捷方式指向此文件）
└── logs/                        # 日志目录
```

---

## 六、内置皮肤清单

首版提供 10 套精选皮肤，覆盖主流审美风格：

| 皮肤名 | 风格 | 类型 | 背景 | 特效 |
|--------|------|------|------|------|
| 午夜极光 Midnight Aurora | 深紫科幻 | dark | 极光渐变 | 渐变动画 |
| 樱花梦 Sakura Dream | 粉色浪漫 | dark | 樱花壁纸 | 毛玻璃 |
| 深海 Deep Ocean | 蓝色静谧 | dark | 海洋壁纸 | 毛玻璃 |
| 森林薄雾 Forest Mist | 绿色自然 | dark | 雾林壁纸 | 毛玻璃 |
| 落日余晖 Sunset Glow | 橙色温暖 | dark | 落日壁纸 | 渐变动画 |
| 霓虹赛博 Neon Cyber | 赛博朋克 | dark | 霓虹线条 | 渐变动画 |
| 极光 Borealis | 冰蓝极简 | dark | 纯色渐变 | 渐变动画 |
| 复古纸 Vintage Paper | 米色怀旧 | light | 纸纹壁纸 | 无 |
| 单色 Monochrome | 极简黑白 | dark | 纯色 | 无 |
| 糖果 Candy Pop | 活力多彩 | light | 糖果色块 | 渐变动画 |

---

## 七、安装与使用

### 7.1 安装流程

```powershell
# 1. 下载 Trae Skin 发布包（ZIP）
# 2. 解压到任意目录
# 3. 运行安装脚本
powershell -ExecutionPolicy Bypass -File scripts\install.ps1

# 安装脚本自动完成：
# - 复制文件到 ~/.trae-skin/
# - 创建桌面快捷方式 "Trae Skin"
# - 安装轻量主题扩展（通过 trae-solo-cn.cmd --install-extension）
# - 复制内置皮肤到 ~/.trae-skin/skins/builtin/
```

### 7.2 日常使用

```
日常使用流程：
1. 双击桌面 "Trae Skin" 快捷方式启动
   -> Trae Work 以 CDP 模式启动，皮肤自动注入
2. 需要切换皮肤时：
   - 点击系统托盘图标，右键选择皮肤
   - 或浏览器打开 localhost:9224 使用 Web 面板
3. 关闭 Trae Work 时，Trae Skin 主程序自动退出
```

### 7.3 卸载流程

```powershell
powershell -ExecutionPolicy Bypass -File scripts\uninstall.ps1

# 卸载脚本自动完成：
# - 删除桌面快捷方式
# - 卸载轻量主题扩展
# - 删除 ~/.trae-skin/ 目录
# - Trae Work 本身完全不受影响
```

---

## 八、技术选型

### 8.1 语言与运行时

| 类别 | 选型 | 理由 |
|------|------|------|
| 开发语言 | **TypeScript 5.x** | 类型安全，Node.js 原生支持 |
| 运行时 | **Node.js 18+** | 独立进程运行，用户机器需安装或随包附带 Node.js |
| 目标平台 | **Windows**（首版） | 用户当前环境为 Windows，聚焦单平台快速交付 |
| 打包 | **pkg** 或 **nexe** | 将 Node.js + 脚本打包为单个 .exe，用户无需单独安装 Node.js |

### 8.2 核心库

| 库 | 版本 | 用途 | 选型理由 |
|----|------|------|---------|
| `chrome-remote-interface` | ^0.33.0 | CDP 客户端 | Trae Work 自带此依赖，成熟稳定的 CDP 客户端库 |
| `ws` | ^8.18.0 | WebSocket 通信 | CDP 底层依赖，处理 WebSocket 连接 |
| `express` | ^4.18.0 | Web 面板 HTTP 服务 | 轻量 Web 服务器，提供静态文件和 API |
| `adm-zip` | ^0.5.10 | .trae-skin 皮肤包解压 | 轻量纯 JS 实现，无原生依赖 |
| `fs-extra` | ^11.0.0 | 文件操作增强 | 提供 `ensureDir`、`copy`、`readJson` 等便捷方法 |
| `glob` | ^10.0.0 | 路径匹配 | 定位 Trae Work 安装路径和主题文件 |

**为什么选 `chrome-remote-interface`：** Trae Work 的 package.json 中已包含此依赖，说明官方也在使用 CDP，方案兼容性有保障。

### 8.3 UI 框架

| 组件 | 选型 | 理由 |
|------|------|------|
| Web 面板 | **原生 HTML/CSS/JS + Express 静态服务** | 面板逻辑简单，无需 React/Vue，保持轻量 |
| 系统托盘 | **Node.js ` Tray` API（Electron 外的方案）** | 使用 `node-systray` 或直接调用 Windows API |

**为什么不选 Electron 做主程序：** 主程序只需要后台运行 + 系统托盘 + 简单 HTTP 服务，引入 Electron 过重。使用 pkg 打包的 Node.js 程序足够轻量。

### 8.4 CSS 注入方案

| 方案 | 选型 | 理由 |
|------|------|------|
| 注入方式 | **CDP `CSS.addStyleSheet`** | 运行时注入，不修改文件，支持动态更新 |
| CSS 生成 | **运行时动态生成** | SkinManager 根据皮肤配置 + 用户参数实时生成 CSS |
| 图片资源 | **base64 内联** | CDP 注入的 CSS 无法引用本地 file://，必须内联 |
| 主题切换 | **CDP `Runtime.evaluate` 执行 VS Code 命令** | 通过 CDP 调用 VS Code 内部 API 切换编辑器配色 |

### 8.5 数据存储

| 数据类型 | 存储方式 | 理由 |
|---------|---------|------|
| 配置文件 | `~/.trae-skin/config.json` | 独立进程不依赖 VS Code 配置体系，用本地 JSON 文件 |
| 皮肤包文件 | `~/.trae-skin/skins/` | 统一管理内置和导入的皮肤 |
| 编辑器主题 | 轻量 VS Code 扩展 + `~/.trae-skin/skins/` | 主题 JSON 通过扩展注册，皮肤包中保存源文件 |
| 日志 | `~/.trae-skin/logs/` | 便于排查问题 |

### 8.6 构建与打包

| 工具 | 选型 | 理由 |
|------|------|------|
| 模块打包 | **webpack 5** | 将 TypeScript 源码打包为 Node.js 可执行的单文件 |
| 编译器 | **ts-loader** + TypeScript 5 | TypeScript 编译 |
| 可执行文件打包 | **pkg** | 将 Node.js 运行时 + 脚本打包为单个 .exe，用户零依赖安装 |
| 主题扩展打包 | **vsce** | 生成轻量主题扩展的 .vsix 文件 |

### 8.7 技术选型总结

| 层次 | 技术 |
|------|------|
| 语言 | TypeScript 5 |
| 运行时 | Node.js 18+（通过 pkg 打包为 .exe） |
| CDP 客户端 | chrome-remote-interface |
| UI 层 | 原生 Web 面板 + 系统托盘（无前端框架） |
| 构建打包 | webpack 5 + ts-loader + pkg |
| 核心库 | chrome-remote-interface（CDP）、express（Web）、adm-zip（解压）、fs-extra（文件） |
| 皮肤注入 | CDP CSS.addStyleSheet（运行时注入，base64 内联图片） |
| 数据存储 | 本地 JSON 文件 + 轻量 VS Code 扩展（主题注册） |

**选型原则：** 以 CDP 为核心，全部使用成熟稳定的 Node.js 生态技术，通过 pkg 打包实现用户零依赖安装。

---

## 九、关键依赖

| 依赖 | 用途 | 版本 |
|------|------|------|
| `chrome-remote-interface` | CDP 客户端，连接 Trae Work 注入 CSS | ^0.33.0 |
| `ws` | WebSocket 通信（CDP 底层） | ^8.18.0 |
| `express` | Web 管理面板 HTTP 服务 | ^4.18.0 |
| `adm-zip` | .trae-skin 皮肤包解压 | ^0.5.10 |
| `fs-extra` | 文件操作增强 | ^11.0.0 |
| `glob` | 路径匹配 | ^10.0.0 |
| `webpack` | 打包构建 | ^5.88.0 |
| `ts-loader` | TypeScript 编译 | ^9.0.0 |
| `typescript` | 类型支持 | ^5.1.0 |
| `pkg` | 打包为 .exe 可执行文件 | ^5.8.0 |

---

## 十、错误处理

| 场景 | 处理方式 |
|------|---------|
| CDP 端口 9223 被占用 | 自动尝试 9224-9229 端口范围，或提示用户关闭占用进程 |
| Trae Work 启动超时 | 最多等待 30 秒，超时后弹出错误提示并记录日志 |
| CDP 连接失败 | 重试 3 次（间隔 2 秒），仍失败则提示用户检查 Trae Work 是否正常运行 |
| 找不到 Trae Work 安装路径 | 引导用户手动指定 `TRAE SOLO CN.exe` 路径 |
| 导入的 .trae-skin 格式错误 | 弹出错误提示具体原因（缺少 skin.json / 格式不符） |
| CSS 注入失败 | 重试 1 次，仍失败则回退到上一个成功皮肤，记录错误日志 |
| 主题切换失败 | 仅外壳皮肤生效，编辑器配色保持上一个，记录警告 |
| 背景图片过大（>500KB） | 自动压缩到 200KB 以下再转 base64 |
| Trae Work 升级后 CDP 结构变化 | 检测页面目标失败时，降级为连接第一个 page 类型目标 |

---

## 十一、测试策略

### 11.1 单元测试

| 模块 | 测试重点 |
|------|---------|
| SkinManager | 皮肤列表加载、切换状态管理、导入校验 |
| CdpEngine | CDP 连接、CSS 注入/移除、重连逻辑、错误恢复 |
| ThemeEngine | 主题切换命令执行、回退逻辑 |
| skinGenerator | CSS 生成正确性、base64 转换、配置参数映射 |

### 11.2 集成测试

- 完整启动流程：快捷方式启动 -> CDP 连接 -> CSS 注入 -> 主题切换 -> 托盘和面板就绪
- 切换流程：选皮肤 -> 移除旧 CSS -> 注入新 CSS -> 主题切换 -> 状态更新
- 导入流程：选文件 -> 解压 -> 校验 -> 复制 -> 刷新
- 还原流程：移除 CSS -> 断开连接 -> 状态清空
- 端口冲突处理：多实例启动场景

### 11.3 手动验收

- 10 套内置皮肤逐一验证视觉效果
- 背景壁纸在编辑器/侧边栏/面板三个区域正确显示
- 毛玻璃和动画效果性能可接受（不卡顿）
- 系统托盘显示正确，右键菜单切换流畅
- Web 面板浏览器打开正常，操作响应及时
- 卸载后 Trae Work 完全恢复，无残留进程和文件
- Trae Work 升级后快捷方式启动仍正常

---

## 十二、风险与应对

| 风险 | 影响 | 应对 |
|------|------|------|
| Trae Work 更新后 CDP 行为变化 | CSS 注入失败 | 降级连接策略 + 日志记录，发布兼容更新 |
| CDP 端口暴露安全风险 | 本地其他程序可连接 | 端口仅绑定 127.0.0.1，不暴露到外网 |
| 用户直接双击原始图标启动 | 皮肤不生效 | 检测到无 CDP 端口时，托盘提示"请通过 Trae Skin 快捷方式启动" |
| base64 图片导致 CSS 过大 | 注入缓慢 | 自动压缩图片，限制单皮肤 CSS 总大小 < 1MB |
| 轻量主题扩展安装失败 | 编辑器配色无法切换 | 外壳皮肤仍可生效，提示用户手动安装主题扩展 |
| pkg 打包后体积过大 | 安装包臃肿 | 使用 nexe 或 sea（Node.js 单执行文件应用）替代 |

---

## 十三、未来扩展

以下功能不在首版范围内，但架构预留扩展空间：

- **在线皮肤商店**：浏览社区皮肤，一键下载安装
- **皮肤编辑器**：可视化编辑器，拖拽调色、设置壁纸，导出 .trae-skin
- **macOS/Linux 支持**：适配不同操作系统的快捷方式和托盘机制
- **皮肤自动切换**：根据时间段自动切换皮肤（白天 light，夜间 dark）
- **VS Code 扩展形态**：若 Trae Work 未来开放扩展市场，可迁移为标准扩展

---

## 十四、与 Codex Dream Skin 的对比

| 对比项 | Codex Dream Skin | Trae Skin |
|--------|-----------------|-----------|
| 目标应用 | Codex Desktop | Trae Work |
| 注入方式 | CDP（本地 loopback） | CDP（本地 loopback） |
| 启动方式 | 桌面快捷方式封装 | 桌面快捷方式封装 |
| 官方文件修改 | 不修改 | 不修改 |
| 编辑器主题 | 仅外壳皮肤 | **外壳皮肤 + 编辑器主题联动** |
| 皮肤包格式 | 自有格式 | `.trae-skin`（ZIP） |
| 内置皮肤 | 25 套 | 10 套 |
| 皮肤导入 | 支持 | 支持 |
| 管理界面 | 命令行 | **Web 面板 + 系统托盘** |
| 还原方式 | 脚本还原 | 一键还原（移除 CSS 注入） |
| 平台 | macOS + Windows | Windows（首版） |

---

## 十五、总结

Trae Skin v2.0 的核心设计原则：

1. **CDP 零侵入**：不修改官方任何文件，运行时注入，断开即恢复
2. **桌面快捷方式封装**：用户双击快捷方式启动，特殊参数透明封装，体验接近正常启动
3. **双层联动**：外壳皮肤（CDP 注入 CSS）+ 编辑器主题（CDP 执行命令），一次切换整体改变
4. **开箱即用 + 可扩展**：内置 10 套精选皮肤，支持导入第三方皮肤包
5. **简约至上**：独立 Node.js 进程，pkg 打包为 .exe，用户零依赖安装
