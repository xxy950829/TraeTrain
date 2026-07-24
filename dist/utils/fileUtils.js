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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureDirs = ensureDirs;
exports.ensureBuiltinSkinsCopied = ensureBuiltinSkinsCopied;
exports.loadConfig = loadConfig;
exports.saveConfig = saveConfig;
exports.readSkinConfig = readSkinConfig;
exports.loadSkinsFromDir = loadSkinsFromDir;
const fs = __importStar(require("fs-extra"));
const path = __importStar(require("path"));
const skin_1 = require("../models/skin");
const constants_1 = require("../models/constants");
async function ensureDirs() {
    await fs.ensureDir(constants_1.DATA_DIR);
    await fs.ensureDir(constants_1.SKINS_DIR);
    await fs.ensureDir(constants_1.BUILTIN_SKINS_DIR);
    await fs.ensureDir(constants_1.IMPORTED_SKINS_DIR);
    await fs.ensureDir(constants_1.LOGS_DIR);
}
const PROJECT_BUILTIN_SKINS = path.join(__dirname, '..', '..', 'builtin-skins');
async function ensureBuiltinSkinsCopied() {
    try {
        if (!(await fs.pathExists(PROJECT_BUILTIN_SKINS)))
            return;
        await fs.ensureDir(constants_1.BUILTIN_SKINS_DIR);
        const srcSkins = await fs.readdir(PROJECT_BUILTIN_SKINS);
        const dstSkins = await fs.readdir(constants_1.BUILTIN_SKINS_DIR);
        for (const skin of srcSkins) {
            if (!dstSkins.includes(skin)) {
                await fs.copy(path.join(PROJECT_BUILTIN_SKINS, skin), path.join(constants_1.BUILTIN_SKINS_DIR, skin));
                console.log(`已复制皮肤: ${skin}`);
            }
        }
    }
    catch (err) {
        console.warn('复制内置皮肤失败:', err.message);
    }
}
async function loadConfig() {
    try {
        const cfg = await fs.readJson(constants_1.CONFIG_FILE);
        return { ...skin_1.DEFAULT_CONFIG, ...cfg };
    }
    catch {
        return { ...skin_1.DEFAULT_CONFIG };
    }
}
async function saveConfig(cfg) {
    await fs.ensureDir(path.dirname(constants_1.CONFIG_FILE));
    await fs.writeJson(constants_1.CONFIG_FILE, cfg, { spaces: 2 });
}
async function readSkinConfig(dir) {
    const file = path.join(dir, 'skin.json');
    const cfg = (await fs.readJson(file));
    if (!cfg.id || !cfg.name) {
        throw new Error(`skin.json 缺少 id 或 name 字段: ${file}`);
    }
    return cfg;
}
async function loadSkinsFromDir(root) {
    if (!(await fs.pathExists(root)))
        return [];
    const entries = await fs.readdir(root, { withFileTypes: true });
    const skins = [];
    for (const e of entries) {
        if (!e.isDirectory())
            continue;
        const dir = path.join(root, e.name);
        try {
            const config = await readSkinConfig(dir);
            const preview = path.join(dir, 'preview.png');
            skins.push({
                id: config.id,
                name: config.name,
                description: config.description,
                type: config.type,
                dir,
                config,
                preview: (await fs.pathExists(preview)) ? preview : undefined,
            });
        }
        catch (err) {
            console.warn(`跳过无效皮肤目录 ${dir}: ${err.message}`);
        }
    }
    return skins;
}
//# sourceMappingURL=fileUtils.js.map