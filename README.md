# Trae Skin

通过 Chrome DevTools Protocol (CDP) 为 **Trae Work**（`TRAE SOLO CN.exe`）注入可逆皮肤的零侵入换肤工具。

- **零侵入**：不修改 Trae Work 的任何文件，皮肤以 `<style>` 标签动态注入，随时可还原
- **桌面应用体验**：皮肤面板以 Edge 独立应用窗口打开（无地址栏），配合系统托盘一键切换
- **9 套内置皮肤**：照片壁纸 + 渐变主题，支持自定义导入

## 快速开始（推荐：双击启动）

1. **首次使用**：双击「安装桌面快捷方式.bat」→ 桌面出现 "Trae Skin" 图标（仅需一次）
2. **日常启动**：双击桌面 "Trae Skin" 图标（或本目录的 `TraeSkin.vbs`）

启动后自动完成：

- Trae Work 以 CDP 调试模式重启（已运行的实例会被关闭，属预期行为）
- 上次使用的皮肤自动恢复
- 皮肤面板以 Edge 应用窗口自动打开（也可通过托盘菜单打开）
- 系统托盘出现 "Trae Skin" 图标：右键切换皮肤 / 还原 / 打开面板

> 调试：双击 `TraeSkin.bat` 会显示控制台，日志输出到 `trae-skin.log`

### 安全软件白名单

若本机装有奇安信天擎（QaxEngManager / TQDefender）等安全软件，可能拦截 CDP 调试注入，
导致皮肤不生效或 Trae Work 闪退。请将以下两项加入白名单/信任区：

1. 本目录 `bin\node.exe`
2. `D:\LeStoreDownload\TRAEWork\TRAE SOLO CN.exe`

## 命令行用法（开发）

```bash
npm run launch            # 启动 Trae Work（CDP 模式）并注入皮肤，打开托盘 + 面板
npm run panel             # 连接已运行的 Trae Work，仅启动面板 + 托盘
npm run list              # 列出所有皮肤
npm run switch -- <id>    # 切换到指定皮肤
npm run restore           # 还原原始外观
npm run build             # 编译到 dist/（tsc + 拷贝 web 静态资源）
npm run typecheck         # TypeScript 类型检查
npm run test              # 纯逻辑测试（无需运行 Trae Work）
```

> **重要**：桌面快捷方式运行的是 `dist/` 编译产物（`bin\node.exe dist\launcher.js`）。
> 修改 `src/` 下任何文件后，必须执行 `npm run build`，双击启动才会生效；
> `npm run launch` 等 ts-node 命令则直接运行源码，无需构建。

## 皮肤

- 运行时皮肤目录：`~/.trae-skin/skins/`（`builtin/` 内置 + `imported/` 导入），首次启动时自动从仓库 `builtin-skins/` 拷贝
- 每套皮肤为一个目录：`skin.json`（配置，格式见 `src/models/skin.ts`）+ `assets/` 背景图
- 背景图注入时内联为 data URI，超过 500KB 自动用 sharp 压缩
- 注意：修改仓库 `builtin-skins/` 对已有安装不生效（只拷贝缺失皮肤），需手动更新 `~/.trae-skin/skins/builtin/` 下对应目录

## 目录结构

```
TraeSkin.vbs              无窗口启动入口（快捷方式指向此处）
TraeSkin.bat              带控制台启动入口（调试）
安装桌面快捷方式.bat       一次性创建桌面图标
bin\node.exe              自带 Node 运行时（v22，无需另装）
dist\                     编译产物（快捷方式实际运行的代码）
builtin-skins\            内置皮肤包（9 套）
src\
  launcher.ts             一键启动入口：杀旧进程 → CDP 启动 → 注入 → 托盘 + 面板
  main.ts                 CLI 入口：list / switch / restore / panel
  core\                   SkinManager（编排）/ skinGenerator（CSS 生成）
                          / cdpEngine（CDP 注入）/ themeEngine（编辑器主题）
  ui\                     webServer（Express 面板）/ tray（托盘）/ web（面板前端）
  utils\                  CDP 客户端 / 文件与图片工具 / 应用窗口打开
scripts\                  逻辑测试与 CDP 调试脚本
trae-skin.log             运行日志
```

## 配置

`~/.trae-skin/config.json`：

| 字段 | 说明 | 默认值 |
|---|---|---|
| `traeWorkExe` | Trae Work 可执行文件路径 | `D:\LeStoreDownload\TRAEWork\TRAE SOLO CN.exe` |
| `currentSkinId` | 当前皮肤（自动维护） | `null` |
| `webPanelPort` | 面板端口 | `9224` |

## License

MIT
