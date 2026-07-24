"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startWebPanel = startWebPanel;
const express_1 = __importDefault(require("express"));
const fs = __importStar(require("fs-extra"));
const path = __importStar(require("path"));
const base64Utils_1 = require("../utils/base64Utils");
/** 面板卡片兜底渐变（无图皮肤按 type 给一组默认色） */
const FALLBACK_COLORS = {
    dark: ['#1a1a2e', '#0f3460'],
    light: ['#e8e0d8', '#cfc4b8'],
};
/** 解析皮肤的预览图本地路径：preview.png 优先，其次 global/editor 背景图 */
async function resolvePreviewFile(skin) {
    if (skin.preview && (await fs.pathExists(skin.preview)))
        return skin.preview;
    const bg = skin.config.effects?.background || {};
    const rootBg = bg.global || bg.editor;
    const src = rootBg?.image?.src;
    if (!src || src.startsWith('data:') || src.startsWith('http'))
        return null;
    const abs = path.isAbsolute(src) ? src : path.join(skin.dir, src);
    return (await fs.pathExists(abs)) ? abs : null;
}
/** 卡片兜底渐变色：取 global/editor 的 colors，否则按 type 默认 */
function fallbackColors(skin) {
    const bg = skin.config.effects?.background || {};
    const rootBg = bg.global || bg.editor;
    if (rootBg?.colors && rootBg.colors.length >= 2)
        return rootBg.colors;
    return FALLBACK_COLORS[skin.type] || FALLBACK_COLORS.dark;
}
function startWebPanel(manager, port) {
    const app = (0, express_1.default)();
    app.use(express_1.default.json());
    app.use(express_1.default.static(path.join(__dirname, 'web')));
    app.get('/api/skins', async (_req, res) => {
        await manager.refresh();
        const skins = await Promise.all(manager.listSkins().map(async (s) => ({
            id: s.id,
            name: s.name,
            description: s.description,
            type: s.type,
            hasPreview: (await resolvePreviewFile(s)) !== null,
            colors: fallbackColors(s),
        })));
        res.json({ current: manager.currentSkinId, skins });
    });
    /** 皮肤预览图：供面板卡片以 <img>/background-image 直接引用 */
    app.get('/api/skins/:id/preview', async (req, res) => {
        const skin = manager.getSkin(req.params.id);
        if (!skin) {
            res.status(404).json({ ok: false, error: '皮肤不存在' });
            return;
        }
        const file = await resolvePreviewFile(skin);
        if (!file) {
            res.status(404).json({ ok: false, error: '该皮肤没有可预览的背景图' });
            return;
        }
        res.setHeader('Content-Type', (0, base64Utils_1.mimeFromExt)(file));
        res.setHeader('Cache-Control', 'public, max-age=3600');
        fs.createReadStream(file).pipe(res);
    });
    app.post('/api/apply', async (req, res) => {
        const id = (req.body || {}).id;
        try {
            await manager.applySkin(id);
            res.json({ ok: true, current: id });
        }
        catch (e) {
            res.status(400).json({ ok: false, error: e.message });
        }
    });
    app.post('/api/restore', async (_req, res) => {
        try {
            await manager.restore();
            res.json({ ok: true });
        }
        catch (e) {
            res.status(400).json({ ok: false, error: e.message });
        }
    });
    return app.listen(port, () => {
        console.log(`Web 管理面板: http://localhost:${port}`);
    });
}
//# sourceMappingURL=webServer.js.map