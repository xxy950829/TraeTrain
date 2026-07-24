"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SkinManager = void 0;
const fileUtils_1 = require("../utils/fileUtils");
const constants_1 = require("../models/constants");
const skinGenerator_1 = require("./skinGenerator");
class SkinManager {
    constructor(cdp, theme, config) {
        this.skins = [];
        this.cdp = cdp;
        this.theme = theme;
        this.config = config;
    }
    get currentSkinId() {
        return this.config.currentSkinId;
    }
    get configData() {
        return this.config;
    }
    static async bootstrap() {
        await (0, fileUtils_1.ensureDirs)();
        await (0, fileUtils_1.ensureBuiltinSkinsCopied)();
        return (0, fileUtils_1.loadConfig)();
    }
    async refresh() {
        const [builtin, imported] = await Promise.all([
            (0, fileUtils_1.loadSkinsFromDir)(constants_1.BUILTIN_SKINS_DIR),
            (0, fileUtils_1.loadSkinsFromDir)(constants_1.IMPORTED_SKINS_DIR),
        ]);
        this.skins = [...builtin, ...imported];
        return this.skins;
    }
    listSkins() {
        return this.skins;
    }
    getSkin(id) {
        return this.skins.find((s) => s.id === id);
    }
    async applySkin(id) {
        const skin = this.getSkin(id);
        if (!skin)
            throw new Error(`未找到皮肤: ${id}`);
        const css = await (0, skinGenerator_1.generateShellCss)(skin.config, skin.dir);
        await this.cdp.updateCss(css);
        await this.theme.applyTheme(skin.config);
        this.config.currentSkinId = id;
        await (0, fileUtils_1.saveConfig)(this.config);
        this.onSkinChanged?.(id);
        console.log(`已切换皮肤: ${skin.name}`);
    }
    async restore() {
        await this.cdp.removeCss();
        this.config.currentSkinId = null;
        await (0, fileUtils_1.saveConfig)(this.config);
        this.onSkinChanged?.(null);
        console.log('已还原原始外观');
    }
}
exports.SkinManager = SkinManager;
//# sourceMappingURL=skinManager.js.map