# Trae Skin 项目长期记忆

## 项目概况
- Trae Skin：通过 CDP 为 Trae Work（原 TRAE SOLO）注入可逆皮肤的零侵入换肤工具
- 技术栈：TypeScript + Node.js + chrome-remote-interface + express + sharp
- Trae Work 安装路径：`D:\LeStoreDownload\TRAEWork\TRAE SOLO CN.exe`（Electron 39 / Chrome 142）
- CDP 端口候选：9223/9225/9226/9227/9228/9229；Web 面板端口：9224
- 用户数据目录：`~/.trae-skin/`；内置皮肤源：项目 `builtin-skins/`

## Trae Work 前端 DOM 结构（solo-lite）
- 根：`#solo-lite-root` / `body.solo-lite`
- 中间层：`#solo-lite-root > div`（main-panel，全屏容器）
- 左侧栏：`.soloLiteMenubar`、`.task-list-base`、`.task-list-base-content`、`.task-list-base-footer`
- 面板：`.panel-container`、`.panel-content`
- **对话区（关键）**：`.solo-lite-chat-panel-container`、`.solo-lite-main-area` —— 官方默认 `background-color: var(--bg-bg-base-default,#fff)` 不透明白底，换肤必须覆盖
- CSS 包位置：`@byted-icube/solo-lite/dist/959.css`（含 chat 区规则）

## 约定
- 皮肤 region 配置在 skin.json 的 `effects.background.<region>`，每 region: { enabled, colors[], opacity, blur, image:{src,opacity,size,position} }
- 背景图必须 base64 内联（CDP 注入 CSS 无法引用 file://）；SVG 用 utf8 内联，大位图用 sharp 压缩到 jpeg
- 生成 CSS 用 `!important` 覆盖官方样式；遮罩色按 skin.type：dark=rgba(0,0,0,n)，light=rgba(255,255,255,n)

## 已知环境障碍
- 本机装了奇安信天擎（QaxEngManager.exe + TQDefender.exe），会拦截 CDP Runtime.evaluate（杀进程）。需加白名单才能跑 `npm run launch` 端到端验证。
- 从 Electron 系终端（WorkBuddy/VS Code）启动 Trae Work 必须清除 ELECTRON_RUN_AS_NODE 环境变量（launcher.ts 已修复）。
