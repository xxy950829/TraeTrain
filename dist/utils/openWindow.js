"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.openPanelWindow = openPanelWindow;
const child_process_1 = require("child_process");
/**
 * 以桌面应用窗口形式打开皮肤面板。
 * Windows 优先 Edge --app 模式（无地址栏/标签页、独立窗口与任务栏图标），
 * Edge 不可用时回退 Chrome --app，再回退系统默认浏览器，保证面板始终可打开。
 */
function openPanelWindow(url) {
    if (process.platform === 'win32') {
        const appArgs = `--app=${url} --window-size=1100,760`;
        (0, child_process_1.exec)(`start "" msedge ${appArgs}`, (err) => {
            if (!err)
                return;
            (0, child_process_1.exec)(`start "" chrome ${appArgs}`, (err2) => {
                if (!err2)
                    return;
                (0, child_process_1.exec)(`start "" "${url}"`);
            });
        });
    }
    else if (process.platform === 'darwin') {
        (0, child_process_1.exec)(`open "${url}"`);
    }
    else {
        (0, child_process_1.exec)(`xdg-open "${url}"`);
    }
}
//# sourceMappingURL=openWindow.js.map