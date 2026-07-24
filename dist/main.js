"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const cdpEngine_1 = require("./core/cdpEngine");
const themeEngine_1 = require("./core/themeEngine");
const skinManager_1 = require("./core/skinManager");
const webServer_1 = require("./ui/webServer");
const tray_1 = require("./ui/tray");
const cdpClient_1 = require("./utils/cdpClient");
const fileUtils_1 = require("./utils/fileUtils");
const constants_1 = require("./models/constants");
async function findActiveCdpPort() {
    for (const p of constants_1.CDP_PORT_CANDIDATES) {
        if (await (0, cdpClient_1.isCdpReady)(p))
            return p;
    }
    return null;
}
async function connectManager() {
    const config = await skinManager_1.SkinManager.bootstrap();
    const port = await findActiveCdpPort();
    if (!port) {
        throw new Error('未检测到运行中的 Trae Work（CDP 端口不可达）。请先运行 npm run launch 启动。');
    }
    const cdp = new cdpEngine_1.CdpEngine();
    await cdp.connect(port);
    const theme = new themeEngine_1.ThemeEngine(cdp);
    const manager = new skinManager_1.SkinManager(cdp, theme, config);
    await manager.refresh();
    return { manager, cdp };
}
async function main() {
    const [cmd, ...rest] = process.argv.slice(2);
    switch (cmd) {
        case 'list': {
            const config = await skinManager_1.SkinManager.bootstrap();
            const [builtin, imported] = await Promise.all([
                (0, fileUtils_1.loadSkinsFromDir)(constants_1.BUILTIN_SKINS_DIR),
                (0, fileUtils_1.loadSkinsFromDir)(constants_1.IMPORTED_SKINS_DIR),
            ]);
            const skins = [...builtin, ...imported];
            console.log(`共 ${skins.length} 套皮肤（当前: ${config.currentSkinId ?? '原始外观'}）`);
            for (const s of skins) {
                const mark = s.id === config.currentSkinId ? ' *' : '  ';
                console.log(`${mark} ${s.id.padEnd(20)} [${s.type}] ${s.name}`);
            }
            break;
        }
        case 'switch': {
            const id = rest[0];
            if (!id) {
                console.error('用法: npm run switch -- <skin-id>');
                process.exit(1);
            }
            const { manager } = await connectManager();
            try {
                await manager.applySkin(id);
                process.exit(0);
            }
            catch (e) {
                console.error(e.message);
                process.exit(1);
            }
        }
        case 'restore': {
            const { manager } = await connectManager();
            try {
                await manager.restore();
                process.exit(0);
            }
            catch (e) {
                console.error(e.message);
                process.exit(1);
            }
        }
        case 'panel':
        case undefined: {
            const config = await skinManager_1.SkinManager.bootstrap();
            const port = await findActiveCdpPort();
            if (!port) {
                console.error('未检测到运行中的 Trae Work，请先运行 npm run launch 启动。');
                process.exit(1);
            }
            const cdp = new cdpEngine_1.CdpEngine();
            await cdp.connect(port);
            const theme = new themeEngine_1.ThemeEngine(cdp);
            const manager = new skinManager_1.SkinManager(cdp, theme, config);
            await manager.refresh();
            const webPort = config.webPanelPort || constants_1.WEB_PANEL_PORT;
            (0, webServer_1.startWebPanel)(manager, webPort);
            await (0, tray_1.createTray)(manager, webPort);
            // 自动打开浏览器到皮肤面板
            setTimeout(() => {
                const url = `http://localhost:${webPort}`;
                console.log(`打开皮肤面板: ${url}`);
                const { exec } = require('child_process');
                if (process.platform === 'win32')
                    exec(`start "" "${url}"`);
                else if (process.platform === 'darwin')
                    exec(`open "${url}"`);
                else
                    exec(`xdg-open "${url}"`);
            }, 600);
            console.log('面板已启动，按 Ctrl+C 退出');
            process.on('SIGINT', async () => {
                try {
                    await cdp.disconnect();
                }
                catch { /* ignore */ }
                process.exit(0);
            });
            break;
        }
        default:
            console.log('Trae Skin 命令行工具');
            console.log('用法:');
            console.log('  npm run launch            以 CDP 模式启动 Trae Work 并注入皮肤');
            console.log('  npm run list              列出所有皮肤');
            console.log('  npm run switch -- <id>    切换到指定皮肤');
            console.log('  npm run restore           还原原始外观');
            console.log('  npm run panel             打开 Web 管理面板（连接已运行的 Trae Work）');
            break;
    }
}
main().catch((e) => {
    console.error(e);
    process.exit(1);
});
//# sourceMappingURL=main.js.map