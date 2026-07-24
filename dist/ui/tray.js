"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTray = createTray;
const child_process_1 = require("child_process");
async function createTray(manager, webPort) {
    let SysTray = null;
    try {
        // systray2 不同版本导出形态不同：有 { default } 或直接挂 SysTray
        const mod = require('systray2');
        SysTray = mod.SysTray || mod.default || mod;
    }
    catch {
        console.warn('systray2 不可用，跳过系统托盘（Web 面板仍可使用）');
        return null;
    }
    const nameOf = (id) => {
        if (!id)
            return '原始外观';
        return manager.getSkin(id)?.name ?? id;
    };
    const buildItems = () => {
        const skins = manager.listSkins();
        const cur = manager.currentSkinId;
        return [
            { id: 0, title: '打开皮肤面板' },
            { id: 1, title: '还原原始外观' },
            { title: '──────────', enabled: false },
            ...skins.map((s, i) => ({
                id: i + 100,
                title: (s.id === cur ? '✓ ' : '   ') + s.name,
            })),
        ];
    };
    let tray;
    try {
        tray = new SysTray({
            menu: {
                icon: '',
                title: 'Trae Skin',
                tooltip: `Trae Skin · ${nameOf(manager.currentSkinId)}`,
                items: buildItems(),
            },
            debug: false,
            copyDir: true,
        });
    }
    catch (e) {
        console.warn('系统托盘创建失败:', e.message);
        return null;
    }
    const refresh = () => {
        try {
            tray.update({
                menu: {
                    icon: '',
                    title: 'Trae Skin',
                    tooltip: `Trae Skin · ${nameOf(manager.currentSkinId)}`,
                    items: buildItems(),
                },
            });
        }
        catch {
            /* ignore */
        }
    };
    try {
        tray.onClick((action) => {
            const id = action?.item?.id;
            if (id === 0) {
                (0, child_process_1.exec)(`start "" "http://localhost:${webPort}"`);
            }
            else if (id === 1) {
                manager.restore().then(refresh).catch(console.error);
            }
            else if (id >= 100) {
                const skin = manager.listSkins()[id - 100];
                if (skin)
                    manager.applySkin(skin.id).then(refresh).catch(console.error);
            }
        });
    }
    catch (e) {
        console.warn('托盘事件绑定失败:', e.message);
    }
    manager.onSkinChanged = () => refresh();
    return {
        update: (name) => {
            try {
                tray.update({
                    menu: { icon: '', title: 'Trae Skin', tooltip: `Trae Skin · ${name}`, items: buildItems() },
                });
            }
            catch {
                /* ignore */
            }
        },
        kill: () => {
            try {
                tray.kill();
            }
            catch {
                /* ignore */
            }
        },
    };
}
//# sourceMappingURL=tray.js.map