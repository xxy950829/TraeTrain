"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateShellCss = generateShellCss;
const base64Utils_1 = require("../utils/base64Utils");
/** 各区域对应的 CSS 选择器（solo-lite 外壳结构） */
const REGION_SELECTORS = {
    global: '#solo-lite-root, body.solo-lite',
    editor: '#solo-lite-root, body.solo-lite',
    // 中间层全屏容器
    'main-panel': '#solo-lite-root > div',
    // 外壳可见区域
    menubar: '.soloLiteMenubar',
    sidebar: '.task-list-base, .task-list-base-content',
    panel: '.panel-container, .panel-content',
    titlebar: '',
    'task-panel': '.task-list-base-footer',
    // 对话展示/编辑区：官方默认是不透明白底 background-color:var(--bg-bg-base-default,#fff)，
    // 必须覆盖为半透明，否则根层壁纸完全被挡住
    'chat-panel': '.solo-lite-chat-panel-container',
    'main-area': '.solo-lite-main-area',
};
/** 未配置时的区域默认值：对话区/中间层几乎完全透明，让壁纸清晰透出 */
const REGION_DEFAULTS = {
    'chat-panel': { opacity: 0.05, blur: 0 },
    'main-area': { opacity: 0.05, blur: 0 },
};
async function generateShellCss(skin, skinDir) {
    const parts = [];
    const bg = skin.effects.background;
    const anim = skin.effects.animations;
    // 1) 根背景（global 或 editor）
    const rootBg = bg.global || bg.editor;
    if (rootBg && rootBg.enabled) {
        parts.push(await buildRootBackgroundCss(rootBg, skin.type, skinDir, anim));
    }
    // 2) 中间层与各区域：消费 per-region 配置，按 type 选遮罩色
    parts.push(buildRegionsCss(bg, skin.type));
    // 3) 额外自定义样式
    if (skin.shell?.extraCss) {
        parts.push(`/* 额外样式 */\n${skin.shell.extraCss}`);
    }
    // 4) 渐变动画 keyframes
    if (anim?.enabled === true && anim.type === 'gradient-shift') {
        parts.push(`@keyframes trae-skin-gradient-shift {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}`);
    }
    return `/* Trae Skin - ${skin.name} (solo-lite) */\n${parts.join('\n\n')}`;
}
/** 解析单个区域背景值：image 优先于 colors，无则 transparent */
async function resolveBgValue(cfg, skinDir) {
    if (cfg.image && cfg.image.src) {
        const dataUri = await (0, base64Utils_1.resolveImageSrc)(skinDir, cfg.image.src);
        if (dataUri) {
            const size = cfg.image.size || 'cover';
            const pos = cfg.image.position || 'center';
            return `url("${dataUri}") ${pos}/${size} no-repeat fixed`;
        }
    }
    if (cfg.colors && cfg.colors.length > 0) {
        return `linear-gradient(135deg, ${cfg.colors.join(', ')})`;
    }
    return 'transparent';
}
/** 按 type 选择遮罩底色，避免白色硬编码盖住深色照片 */
function maskColor(type, opacity) {
    return type === 'dark'
        ? `rgba(0, 0, 0, ${opacity})`
        : `rgba(255, 255, 255, ${opacity})`;
}
/** 根容器背景：照片清晰做底，opacity 通过 ::before 遮罩层控制 */
async function buildRootBackgroundCss(cfg, type, skinDir, anim) {
    const useAnim = anim?.enabled === true && anim.type === 'gradient-shift';
    const bgValue = await resolveBgValue(cfg, skinDir);
    // opacity：image.opacity 优先，否则 cfg.opacity，默认 1.0（完全清晰）
    const opacity = cfg.image?.opacity !== undefined
        ? cfg.image.opacity
        : cfg.opacity ?? 1.0;
    const animRule = useAnim
        ? `  animation: trae-skin-gradient-shift ${anim.duration || 8}s ease infinite !important;\n`
        : '';
    // 若 opacity < 1，叠加一层 ::before 做半透明遮罩，让背景图既清晰又可控
    const mask = opacity < 1
        ? `\n#solo-lite-root::before, body.solo-lite::before {
  content: '';
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background: ${maskColor(type, 1 - opacity)};
}`
        : '';
    return `/* 根容器背景 */
#solo-lite-root,
body.solo-lite {
  position: relative;
  background: ${bgValue} !important;
  background-size: cover !important;
  background-attachment: fixed !important;
  opacity: 1;
${animRule}}${mask}`;
}
/** 中间层 + 各区域：用各自 region 配置，遮罩色按 type 决定 */
function buildRegionsCss(bg, type) {
    const parts = [];
    // 中间层 main-panel：全屏容器，决定整体可见度
    const mainPanel = bg['main-panel'];
    // 硬上限：opacity 最大 0.1、blur 强制 0，保证壁纸清晰透出
    const mainOpacity = Math.min(mainPanel?.enabled ? (mainPanel.opacity ?? 0.1) : 0.1, 0.1);
    const mainBlur = 0;
    const mainBg = mainPanel?.enabled && mainPanel.colors?.length
        ? `linear-gradient(135deg, ${mainPanel.colors.join(', ')})`
        : maskColor(type, mainOpacity);
    parts.push(`/* 中间层全屏容器 */
#solo-lite-root > div {
  position: relative;
  z-index: 1;
  background: ${mainBg} !important;
  backdrop-filter: blur(${mainBlur}px) !important;
}`);
    // 其余区域
    const regionOrder = ['menubar', 'sidebar', 'panel', 'titlebar', 'task-panel', 'chat-panel', 'main-area'];
    for (const key of regionOrder) {
        const cfg = bg[key];
        const sel = REGION_SELECTORS[key];
        if (!sel)
            continue;
        const dft = REGION_DEFAULTS[key] || { opacity: 0.05, blur: 0 };
        if (cfg && cfg.enabled) {
            // 硬上限：opacity 最大 0.1、blur 强制 0，保证壁纸清晰透出
            const opacity = Math.min(cfg.opacity ?? dft.opacity, 0.1);
            const blur = 0;
            const bgVal = cfg.colors && cfg.colors.length
                ? `linear-gradient(135deg, ${cfg.colors.join(', ')})`
                : maskColor(type, opacity);
            parts.push(`/* ${key} */
${sel} {
  position: relative;
  z-index: 2;
  background: ${bgVal} !important;
  backdrop-filter: blur(${blur}px) !important;
}`);
        }
        else {
            // 未配置时给一个保守的半透明兜底
            parts.push(`/* ${key}（默认） */
${sel} {
  background: ${maskColor(type, dft.opacity)} !important;
  backdrop-filter: blur(${dft.blur}px) !important;
}`);
        }
    }
    // 3) 全局穿透规则：把可能挡住背景图的不透明容器强制变透明，
    //    包括 sidebar 内的子节点、welcome 屏、新建任务屏等所有可能的遮挡层
    //    【关键】不要清掉根容器的 background-image，所以用 #solo-lite-root 内的后代选择器 #solo-lite-root *
    parts.push(`/* 全局穿透：让背景壁纸清晰显示在最下层，所有子容器不遮挡 */
#solo-lite-root *,
.soloLiteMenubar,
.task-list-base,
.task-list-base-content,
.task-list-base-footer,
.task-list-base-collapse-trigger,
.task-list-base-search,
.panel-container,
.panel-content,
.solo-lite-chat-panel-container,
.solo-lite-chat-panel-content,
.solo-lite-chat-panel-main,
.solo-lite-chat-container,
.solo-lite-main-area,
.solo-lite-split-panel-container,
.solo-lite-split-panel,
.initial-chat-panel,
.initial-chat-container,
.welcome-panel,
.welcome-container,
.home-panel,
.new-chat-panel,
[class*="welcome"],
[class*="initial-"],
[class*="chat-container"],
[class*="panel-container"],
[class*="panel-content"],
[class*="main-area"],
[class*="task-list"],
[class*="chat-panel"] {
  background-color: transparent !important;
  background-image: none !important;
}`);
    return `/* 各区域背景 */\n${parts.join('\n\n')}`;
}
//# sourceMappingURL=skinGenerator.js.map